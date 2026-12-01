import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export const DATA_DIR = path.resolve(process.cwd(), 'data');
export const PDF_DIR = path.resolve(DATA_DIR, 'pdfs');
const DB_PATH = path.resolve(DATA_DIR, 'openfolio.db');

fs.mkdirSync(PDF_DIR, { recursive: true });

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS documents (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    author TEXT NOT NULL DEFAULT 'Unknown Author',
    category TEXT NOT NULL DEFAULT 'Uploaded',
    description TEXT NOT NULL DEFAULT '',
    filename TEXT NOT NULL,
    file_size INTEGER NOT NULL DEFAULT 0,
    page_count INTEGER NOT NULL DEFAULT 1,
    source_type TEXT NOT NULL DEFAULT 'uploaded' CHECK (source_type IN ('uploaded', 'library', 'url')),
    source_url TEXT,
    is_starred INTEGER NOT NULL DEFAULT 0,
    last_page INTEGER NOT NULL DEFAULT 1,
    zoom_level REAL NOT NULL DEFAULT 1.15,
    reader_font_size INTEGER NOT NULL DEFAULT 17,
    view_mode TEXT NOT NULL DEFAULT 'pdf' CHECK (view_mode IN ('pdf', 'text')),
    ai_summary TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS bookmarks (
    id TEXT PRIMARY KEY,
    document_id TEXT NOT NULL,
    page_number INTEGER NOT NULL,
    label TEXT NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    color TEXT NOT NULL DEFAULT 'indigo' CHECK (color IN ('indigo', 'amber', 'emerald', 'rose')),
    created_at TEXT NOT NULL,
    FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS ai_messages (
    id TEXT PRIMARY KEY,
    document_id TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
    content TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_bookmarks_doc_page ON bookmarks(document_id, page_number);
  CREATE INDEX IF NOT EXISTS idx_ai_messages_doc ON ai_messages(document_id, created_at);

  CREATE TABLE IF NOT EXISTS highlights (
    id TEXT PRIMARY KEY,
    document_id TEXT NOT NULL,
    page_number INTEGER NOT NULL,
    selected_text TEXT NOT NULL,
    color TEXT NOT NULL DEFAULT '#FDE047',
    style_type TEXT NOT NULL DEFAULT 'highlight' CHECK (style_type IN ('highlight', 'text')),
    rects_json TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL,
    FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_highlights_doc_page ON highlights(document_id, page_number);

  CREATE TABLE IF NOT EXISTS page_ocr (
    document_id TEXT NOT NULL,
    page_number INTEGER NOT NULL,
    paragraphs_json TEXT NOT NULL DEFAULT '[]',
    raw_text TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL,
    PRIMARY KEY (document_id, page_number),
    FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
  );
`);

try {
  const cols = db.prepare('PRAGMA table_info(highlights)').all() as Array<{ name: string }>;
  if (!cols.some((c) => c.name === 'style_type')) {
    db.exec("ALTER TABLE highlights ADD COLUMN style_type TEXT NOT NULL DEFAULT 'highlight'");
  }
} catch {
  // ignore migration check failure
}

try {
  db.exec(`
    UPDATE documents
    SET category = 'Technology'
    WHERE category = 'Open Source';

    UPDATE documents
    SET title = 'Software Engineering Collaboration Handbook',
        description = 'A practical engineering field guide covering Git branching workflows, code review etiquette, and sustainable team stewardship.'
    WHERE id = 'lib-opensource-handbook' AND title LIKE '%Open Source%';

    UPDATE bookmarks
    SET label = 'Core Collaboration Principles',
        note = 'Overview of team collaboration and transparency.'
    WHERE document_id = 'lib-opensource-handbook' AND label = 'Core Open Source Principles';
  `);
} catch {
  // ignore cleanup migration failure
}

export interface DocumentRow {
  id: string;
  title: string;
  author: string;
  category: string;
  description: string;
  filename: string;
  file_size: number;
  page_count: number;
  source_type: 'uploaded' | 'library' | 'url';
  source_url: string | null;
  is_starred: number;
  last_page: number;
  zoom_level: number;
  reader_font_size: number;
  view_mode: 'pdf' | 'text';
  ai_summary: string | null;
  created_at: string;
  updated_at: string;
  bookmark_count?: number;
}

export interface BookmarkRow {
  id: string;
  document_id: string;
  page_number: number;
  label: string;
  note: string;
  color: 'indigo' | 'amber' | 'emerald' | 'rose';
  created_at: string;
}

export interface AiMessageRow {
  id: string;
  document_id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

export interface HighlightRow {
  id: string;
  document_id: string;
  page_number: number;
  selected_text: string;
  color: string;
  style_type: 'highlight' | 'text';
  rects_json: string;
  created_at: string;
}

export function listDocuments(): DocumentRow[] {
  try {
    const stmt = db.prepare(`
      SELECT
        d.*,
        COUNT(b.id) AS bookmark_count
      FROM documents d
      LEFT JOIN bookmarks b ON b.document_id = d.id
      GROUP BY d.id
      ORDER BY d.is_starred DESC, d.updated_at DESC
    `);
    return stmt.all() as unknown as DocumentRow[];
  } catch (error) {
    console.error('Database query failed in listDocuments:', error);
    throw new Error('Failed to load documents from storage.', { cause: error });
  }
}

export function getDocumentById(id: string): DocumentRow | undefined {
  try {
    const stmt = db.prepare(`
      SELECT
        d.*,
        (SELECT COUNT(*) FROM bookmarks b WHERE b.document_id = d.id) AS bookmark_count
      FROM documents d
      WHERE d.id = ?
    `);
    return stmt.get(id) as unknown as DocumentRow | undefined;
  } catch (error) {
    console.error('Database query failed in getDocumentById:', error);
    throw new Error('Failed to load document record.', { cause: error });
  }
}

export function createDocument(input: {
  id: string;
  title: string;
  author: string;
  category: string;
  description: string;
  filename: string;
  file_size: number;
  page_count: number;
  source_type: 'uploaded' | 'library' | 'url';
  source_url?: string | null;
  is_starred?: number;
}): DocumentRow {
  try {
    const now = new Date().toISOString();
    const stmt = db.prepare(`
      INSERT INTO documents (
        id, title, author, category, description, filename,
        file_size, page_count, source_type, source_url, is_starred,
        last_page, zoom_level, reader_font_size, view_mode,
        ai_summary, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1.15, 17, 'pdf', NULL, ?, ?)
    `);
    stmt.run(
      input.id,
      input.title,
      input.author,
      input.category,
      input.description,
      input.filename,
      input.file_size,
      input.page_count,
      input.source_type,
      input.source_url ?? null,
      input.is_starred ?? 0,
      now,
      now
    );
    return getDocumentById(input.id)!;
  } catch (error) {
    console.error('Database query failed in createDocument:', error);
    throw new Error('Failed to save document metadata.', { cause: error });
  }
}

export function updateDocument(
  id: string,
  updates: {
    title?: string;
    is_starred?: number;
    last_page?: number;
    page_count?: number;
    zoom_level?: number;
    reader_font_size?: number;
    view_mode?: 'pdf' | 'text';
    ai_summary?: string | null;
  }
): DocumentRow | undefined {
  try {
    const existing = getDocumentById(id);
    if (!existing) return undefined;

    const nextTitle = updates.title ?? existing.title;
    const nextStarred = updates.is_starred ?? existing.is_starred;
    const nextPageCount = updates.page_count ?? existing.page_count;
    const nextPage = Math.max(1, Math.min(nextPageCount, updates.last_page ?? existing.last_page));
    const nextZoom = updates.zoom_level ?? existing.zoom_level;
    const nextFont = updates.reader_font_size ?? existing.reader_font_size;
    const nextMode = updates.view_mode ?? existing.view_mode;
    const nextSummary = updates.ai_summary !== undefined ? updates.ai_summary : existing.ai_summary;
    const now = new Date().toISOString();

    const stmt = db.prepare(`
      UPDATE documents
      SET
        title = ?,
        is_starred = ?,
        page_count = ?,
        last_page = ?,
        zoom_level = ?,
        reader_font_size = ?,
        view_mode = ?,
        ai_summary = ?,
        updated_at = ?
      WHERE id = ?
    `);
    stmt.run(
      nextTitle,
      nextStarred,
      nextPageCount,
      nextPage,
      nextZoom,
      nextFont,
      nextMode,
      nextSummary,
      now,
      id
    );
    return getDocumentById(id);
  } catch (error) {
    console.error('Database query failed in updateDocument:', error);
    throw new Error('Failed to update document preferences.', { cause: error });
  }
}

export function deleteDocument(id: string): boolean {
  try {
    const stmt = db.prepare('DELETE FROM documents WHERE id = ?');
    const info = stmt.run(id);
    return Number(info.changes) > 0;
  } catch (error) {
    console.error('Database query failed in deleteDocument:', error);
    throw new Error('Failed to delete document.', { cause: error });
  }
}

export function listBookmarksForDocument(documentId: string): BookmarkRow[] {
  try {
    const stmt = db.prepare(`
      SELECT * FROM bookmarks
      WHERE document_id = ?
      ORDER BY page_number ASC, created_at ASC
    `);
    return stmt.all(documentId) as unknown as BookmarkRow[];
  } catch (error) {
    console.error('Database query failed in listBookmarksForDocument:', error);
    throw new Error('Failed to load bookmarks.', { cause: error });
  }
}

export function createBookmark(input: {
  id: string;
  document_id: string;
  page_number: number;
  label: string;
  note?: string;
  color?: 'indigo' | 'amber' | 'emerald' | 'rose';
}): BookmarkRow {
  try {
    const now = new Date().toISOString();
    const stmt = db.prepare(`
      INSERT INTO bookmarks (id, document_id, page_number, label, note, color, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      input.id,
      input.document_id,
      input.page_number,
      input.label,
      input.note ?? '',
      input.color ?? 'indigo',
      now
    );
    const fetchStmt = db.prepare('SELECT * FROM bookmarks WHERE id = ?');
    return fetchStmt.get(input.id) as unknown as BookmarkRow;
  } catch (error) {
    console.error('Database query failed in createBookmark:', error);
    throw new Error('Failed to create bookmark.', { cause: error });
  }
}

export function updateBookmark(
  bookmarkId: string,
  updates: {
    label?: string;
    note?: string;
    color?: 'indigo' | 'amber' | 'emerald' | 'rose';
  }
): BookmarkRow | undefined {
  try {
    const existingStmt = db.prepare('SELECT * FROM bookmarks WHERE id = ?');
    const existing = existingStmt.get(bookmarkId) as unknown as BookmarkRow | undefined;
    if (!existing) return undefined;

    const stmt = db.prepare(`
      UPDATE bookmarks
      SET label = ?, note = ?, color = ?
      WHERE id = ?
    `);
    stmt.run(
      updates.label ?? existing.label,
      updates.note ?? existing.note,
      updates.color ?? existing.color,
      bookmarkId
    );
    return existingStmt.get(bookmarkId) as unknown as BookmarkRow;
  } catch (error) {
    console.error('Database query failed in updateBookmark:', error);
    throw new Error('Failed to update bookmark.', { cause: error });
  }
}

export function deleteBookmark(bookmarkId: string): boolean {
  try {
    const stmt = db.prepare('DELETE FROM bookmarks WHERE id = ?');
    const info = stmt.run(bookmarkId);
    return Number(info.changes) > 0;
  } catch (error) {
    console.error('Database query failed in deleteBookmark:', error);
    throw new Error('Failed to delete bookmark.', { cause: error });
  }
}

export function listAiMessages(documentId: string): AiMessageRow[] {
  try {
    const stmt = db.prepare(`
      SELECT * FROM ai_messages
      WHERE document_id = ?
      ORDER BY created_at ASC
    `);
    return stmt.all(documentId) as unknown as AiMessageRow[];
  } catch (error) {
    console.error('Database query failed in listAiMessages:', error);
    throw new Error('Failed to load AI chat history.', { cause: error });
  }
}

export function addAiMessage(input: {
  id: string;
  document_id: string;
  role: 'user' | 'assistant';
  content: string;
}): AiMessageRow {
  try {
    const now = new Date().toISOString();
    const stmt = db.prepare(`
      INSERT INTO ai_messages (id, document_id, role, content, created_at)
      VALUES (?, ?, ?, ?, ?)
    `);
    stmt.run(input.id, input.document_id, input.role, input.content, now);
    const fetchStmt = db.prepare('SELECT * FROM ai_messages WHERE id = ?');
    return fetchStmt.get(input.id) as unknown as AiMessageRow;
  } catch (error) {
    console.error('Database query failed in addAiMessage:', error);
    throw new Error('Failed to store AI message.', { cause: error });
  }
}

export function clearAiMessages(documentId: string): void {
  try {
    const stmt = db.prepare('DELETE FROM ai_messages WHERE document_id = ?');
    stmt.run(documentId);
  } catch (error) {
    console.error('Database query failed in clearAiMessages:', error);
    throw new Error('Failed to clear AI chat history.', { cause: error });
  }
}

export function countLibraryDocuments(): number {
  try {
    const stmt = db.prepare("SELECT COUNT(*) AS count FROM documents WHERE source_type = 'library'");
    const row = stmt.get() as unknown as { count: number };
    return Number(row?.count ?? 0);
  } catch (error) {
    console.error('Database query failed in countLibraryDocuments:', error);
    return 0;
  }
}

export function listHighlightsForDocument(documentId: string): HighlightRow[] {
  try {
    const stmt = db.prepare(`
      SELECT * FROM highlights
      WHERE document_id = ?
      ORDER BY page_number ASC, created_at ASC
    `);
    return stmt.all(documentId) as unknown as HighlightRow[];
  } catch (error) {
    console.error('Database query failed in listHighlightsForDocument:', error);
    throw new Error('Failed to load highlights.', { cause: error });
  }
}

export function createHighlight(input: {
  id: string;
  document_id: string;
  page_number: number;
  selected_text: string;
  color: string;
  style_type?: 'highlight' | 'text';
  rects_json: string;
}): HighlightRow {
  try {
    const now = new Date().toISOString();
    const stmt = db.prepare(`
      INSERT INTO highlights (id, document_id, page_number, selected_text, color, style_type, rects_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      input.id,
      input.document_id,
      input.page_number,
      input.selected_text,
      input.color,
      input.style_type ?? 'highlight',
      input.rects_json,
      now
    );
    const fetchStmt = db.prepare('SELECT * FROM highlights WHERE id = ?');
    return fetchStmt.get(input.id) as unknown as HighlightRow;
  } catch (error) {
    console.error('Database query failed in createHighlight:', error);
    throw new Error('Failed to save highlight.', { cause: error });
  }
}

export function updateHighlight(
  highlightId: string,
  updates: { color?: string; style_type?: 'highlight' | 'text' }
): HighlightRow | undefined {
  try {
    const existingStmt = db.prepare('SELECT * FROM highlights WHERE id = ?');
    const existing = existingStmt.get(highlightId) as unknown as HighlightRow | undefined;
    if (!existing) return undefined;

    const stmt = db.prepare('UPDATE highlights SET color = ?, style_type = ? WHERE id = ?');
    stmt.run(updates.color ?? existing.color, updates.style_type ?? existing.style_type, highlightId);
    return existingStmt.get(highlightId) as unknown as HighlightRow;
  } catch (error) {
    console.error('Database query failed in updateHighlight:', error);
    throw new Error('Failed to update highlight.', { cause: error });
  }
}

export function deleteHighlight(highlightId: string): boolean {
  try {
    const stmt = db.prepare('DELETE FROM highlights WHERE id = ?');
    const info = stmt.run(highlightId);
    return Number(info.changes) > 0;
  } catch (error) {
    console.error('Database query failed in deleteHighlight:', error);
    throw new Error('Failed to delete highlight.', { cause: error });
  }
}

export interface PageOcrRow {
  document_id: string;
  page_number: number;
  paragraphs_json: string;
  raw_text: string;
  updated_at: string;
}

export function listPageOcrForDocument(documentId: string): PageOcrRow[] {
  try {
    const stmt = db.prepare(`
      SELECT * FROM page_ocr
      WHERE document_id = ?
      ORDER BY page_number ASC
    `);
    return stmt.all(documentId) as unknown as PageOcrRow[];
  } catch (error) {
    console.error('Database query failed in listPageOcrForDocument:', error);
    throw new Error('Failed to load OCR pages.', { cause: error });
  }
}

export function upsertPageOcr(input: {
  document_id: string;
  page_number: number;
  paragraphs_json: string;
  raw_text: string;
}): PageOcrRow {
  try {
    const now = new Date().toISOString();
    const stmt = db.prepare(`
      INSERT INTO page_ocr (document_id, page_number, paragraphs_json, raw_text, updated_at)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(document_id, page_number) DO UPDATE SET
        paragraphs_json = excluded.paragraphs_json,
        raw_text = excluded.raw_text,
        updated_at = excluded.updated_at
    `);
    stmt.run(
      input.document_id,
      input.page_number,
      input.paragraphs_json,
      input.raw_text,
      now
    );
    const getStmt = db.prepare('SELECT * FROM page_ocr WHERE document_id = ? AND page_number = ?');
    return getStmt.get(input.document_id, input.page_number) as unknown as PageOcrRow;
  } catch (error) {
    console.error('Database query failed in upsertPageOcr:', error);
    throw new Error('Failed to save OCR text.', { cause: error });
  }
}
