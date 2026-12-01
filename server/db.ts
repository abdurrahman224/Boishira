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
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'author', 'admin')),
    education_board TEXT NOT NULL DEFAULT '',
    institution_type TEXT NOT NULL DEFAULT '',
    polytechnic TEXT NOT NULL DEFAULT '',
    department TEXT NOT NULL DEFAULT '',
    semester TEXT NOT NULL DEFAULT '',
    batch TEXT NOT NULL DEFAULT '',
    bio TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    last_active_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS app_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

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
    owner_id TEXT,
    owner_role TEXT NOT NULL DEFAULT 'system',
    visibility TEXT NOT NULL DEFAULT 'public',
    approval_status TEXT NOT NULL DEFAULT 'approved',
    rejection_reason TEXT NOT NULL DEFAULT '',
    education_board TEXT NOT NULL DEFAULT '',
    institution_type TEXT NOT NULL DEFAULT '',
    polytechnic TEXT NOT NULL DEFAULT '',
    department TEXT NOT NULL DEFAULT '',
    semester TEXT NOT NULL DEFAULT '',
    batch TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS document_reads (
    document_id TEXT NOT NULL,
    reader_key TEXT NOT NULL,
    user_id TEXT,
    last_page INTEGER NOT NULL DEFAULT 1,
    max_page_reached INTEGER NOT NULL DEFAULT 1,
    total_opens INTEGER NOT NULL DEFAULT 1,
    zoom_level REAL NOT NULL DEFAULT 1.15,
    reader_font_size INTEGER NOT NULL DEFAULT 17,
    view_mode TEXT NOT NULL DEFAULT 'pdf' CHECK (view_mode IN ('pdf', 'text')),
    last_read_at TEXT NOT NULL,
    PRIMARY KEY (document_id, reader_key),
    FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS user_stars (
    user_id TEXT NOT NULL,
    document_id TEXT NOT NULL,
    created_at TEXT NOT NULL,
    PRIMARY KEY (user_id, document_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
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
  CREATE INDEX IF NOT EXISTS idx_doc_reads_user ON document_reads(user_id, last_read_at);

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

// Safe incremental column migrations for existing databases
try {
  const hlCols = db.prepare('PRAGMA table_info(highlights)').all() as Array<{ name: string }>;
  if (!hlCols.some((c) => c.name === 'style_type')) {
    db.exec("ALTER TABLE highlights ADD COLUMN style_type TEXT NOT NULL DEFAULT 'highlight'");
  }

  const userCols = db.prepare('PRAGMA table_info(users)').all() as Array<{ name: string }>;
  const existingUserCols = new Set(userCols.map((c) => c.name));
  const userMigrations: Array<[string, string]> = [
    ['education_board', "ALTER TABLE users ADD COLUMN education_board TEXT NOT NULL DEFAULT ''"],
    ['institution_type', "ALTER TABLE users ADD COLUMN institution_type TEXT NOT NULL DEFAULT ''"],
  ];
  for (const [colName, sql] of userMigrations) {
    if (!existingUserCols.has(colName)) {
      db.exec(sql);
    }
  }

  const docCols = db.prepare('PRAGMA table_info(documents)').all() as Array<{ name: string }>;
  const existingDocCols = new Set(docCols.map((c) => c.name));
  const docMigrations: Array<[string, string]> = [
    ['owner_id', 'ALTER TABLE documents ADD COLUMN owner_id TEXT'],
    ['owner_role', "ALTER TABLE documents ADD COLUMN owner_role TEXT NOT NULL DEFAULT 'system'"],
    ['visibility', "ALTER TABLE documents ADD COLUMN visibility TEXT NOT NULL DEFAULT 'public'"],
    ['approval_status', "ALTER TABLE documents ADD COLUMN approval_status TEXT NOT NULL DEFAULT 'approved'"],
    ['rejection_reason', "ALTER TABLE documents ADD COLUMN rejection_reason TEXT NOT NULL DEFAULT ''"],
    ['education_board', "ALTER TABLE documents ADD COLUMN education_board TEXT NOT NULL DEFAULT ''"],
    ['institution_type', "ALTER TABLE documents ADD COLUMN institution_type TEXT NOT NULL DEFAULT ''"],
    ['polytechnic', "ALTER TABLE documents ADD COLUMN polytechnic TEXT NOT NULL DEFAULT ''"],
    ['department', "ALTER TABLE documents ADD COLUMN department TEXT NOT NULL DEFAULT ''"],
    ['semester', "ALTER TABLE documents ADD COLUMN semester TEXT NOT NULL DEFAULT ''"],
    ['batch', "ALTER TABLE documents ADD COLUMN batch TEXT NOT NULL DEFAULT ''"],
  ];
  for (const [colName, sql] of docMigrations) {
    if (!existingDocCols.has(colName)) {
      db.exec(sql);
    }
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

export type UserRole = 'user' | 'author' | 'admin';
export type DocumentVisibility = 'public' | 'private';
export type ApprovalStatus = 'approved' | 'pending' | 'rejected';

export interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  education_board: string;
  institution_type: string;
  polytechnic: string;
  department: string;
  semester: string;
  batch: string;
  bio: string;
  created_at: string;
  last_active_at: string;
}

export type PublicUserRow = Omit<UserRow, 'password_hash'>;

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
  owner_id: string | null;
  owner_role: 'system' | UserRole;
  visibility: DocumentVisibility;
  approval_status: ApprovalStatus;
  rejection_reason: string;
  education_board: string;
  institution_type: string;
  polytechnic: string;
  department: string;
  semester: string;
  batch: string;
  unique_readers?: number;
  total_opens?: number;
  avg_progress_pct?: number;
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

export interface PageOcrRow {
  document_id: string;
  page_number: number;
  paragraphs_json: string;
  raw_text: string;
  updated_at: string;
}

export function sanitizeUser(row: UserRow): PublicUserRow {
  const { password_hash: _ignored, ...safe } = row;
  return safe;
}

export function getAppSetting(key: string): string | undefined {
  const row = db.prepare('SELECT value FROM app_settings WHERE key = ?').get(key) as
    | { value: string }
    | undefined;
  return row?.value;
}

export function setAppSetting(key: string, value: string): void {
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO app_settings (key, value, updated_at)
    VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
  `).run(key, value, now);
}

export function getUserByEmail(email: string): UserRow | undefined {
  const normalized = email.trim().toLowerCase();
  return db.prepare('SELECT * FROM users WHERE email = ?').get(normalized) as unknown as
    | UserRow
    | undefined;
}

export function getUserById(id: string): UserRow | undefined {
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id) as unknown as UserRow | undefined;
}

export function getAdminUser(): UserRow | undefined {
  return db
    .prepare("SELECT * FROM users WHERE role = 'admin' ORDER BY created_at ASC LIMIT 1")
    .get() as unknown as UserRow | undefined;
}

export function createUserAccount(input: {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  education_board?: string;
  institution_type?: string;
  polytechnic?: string;
  department?: string;
  semester?: string;
  batch?: string;
  bio?: string;
}): UserRow {
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO users (
      id, name, email, password_hash, role,
      education_board, institution_type, polytechnic, department, semester, batch, bio,
      created_at, last_active_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    input.id,
    input.name.trim(),
    input.email.trim().toLowerCase(),
    input.password_hash,
    input.role,
    input.education_board ?? '',
    input.institution_type ?? '',
    input.polytechnic ?? '',
    input.department ?? '',
    input.semester ?? '',
    input.batch ?? '',
    input.bio ?? '',
    now,
    now
  );
  return getUserById(input.id)!;
}

export function updateUserProfile(
  id: string,
  updates: {
    name?: string;
    education_board?: string;
    institution_type?: string;
    polytechnic?: string;
    department?: string;
    semester?: string;
    batch?: string;
    bio?: string;
  }
): UserRow | undefined {
  const existing = getUserById(id);
  if (!existing) return undefined;
  const now = new Date().toISOString();
  db.prepare(`
    UPDATE users
    SET name = ?, education_board = ?, institution_type = ?, polytechnic = ?, department = ?, semester = ?, batch = ?, bio = ?, last_active_at = ?
    WHERE id = ?
  `).run(
    updates.name?.trim() || existing.name,
    updates.education_board !== undefined ? updates.education_board.trim() : existing.education_board,
    updates.institution_type !== undefined ? updates.institution_type.trim() : existing.institution_type,
    updates.polytechnic !== undefined ? updates.polytechnic.trim() : existing.polytechnic,
    updates.department !== undefined ? updates.department.trim() : existing.department,
    updates.semester !== undefined ? updates.semester.trim() : existing.semester,
    updates.batch !== undefined ? updates.batch.trim() : existing.batch,
    updates.bio !== undefined ? updates.bio.trim() : existing.bio,
    now,
    id
  );
  return getUserById(id);
}

export function touchUserActivity(id: string): void {
  const now = new Date().toISOString();
  db.prepare('UPDATE users SET last_active_at = ? WHERE id = ?').run(now, id);
}

export function canViewerAccessDocument(
  doc: DocumentRow,
  viewer?: PublicUserRow | null
): boolean {
  if (viewer?.role === 'admin') return true;
  if (doc.owner_id && viewer && doc.owner_id === viewer.id) return true;
  if (doc.visibility === 'private') return false;
  if (doc.approval_status !== 'approved') return false;
  return true;
}

export function listDocuments(viewer: PublicUserRow | null = null): DocumentRow[] {
  try {
    const stmt = db.prepare(`
      SELECT
        d.*,
        COUNT(DISTINCT b.id) AS bookmark_count,
        COUNT(DISTINCT dr.reader_key) AS unique_readers,
        COALESCE(SUM(dr.total_opens), 0) AS total_opens
      FROM documents d
      LEFT JOIN bookmarks b ON b.document_id = d.id
      LEFT JOIN document_reads dr ON dr.document_id = d.id
      GROUP BY d.id
      ORDER BY d.is_starred DESC, d.updated_at DESC
    `);
    const allRows = stmt.all() as unknown as DocumentRow[];
    const visible = allRows.filter((doc) => canViewerAccessDocument(doc, viewer));

    if (!viewer) {
      return visible;
    }

    const starRows = db
      .prepare('SELECT document_id FROM user_stars WHERE user_id = ?')
      .all(viewer.id) as Array<{ document_id: string }>;
    const starredSet = new Set(starRows.map((r) => r.document_id));

    const readRows = db
      .prepare('SELECT * FROM document_reads WHERE reader_key = ?')
      .all(`user:${viewer.id}`) as Array<{
      document_id: string;
      last_page: number;
      zoom_level: number;
      reader_font_size: number;
      view_mode: 'pdf' | 'text';
    }>;
    const readMap = new Map(readRows.map((r) => [r.document_id, r]));

    return visible.map((doc) => {
      const personalRead = readMap.get(doc.id);
      return {
        ...doc,
        is_starred: starredSet.has(doc.id) ? 1 : doc.owner_id === viewer.id ? doc.is_starred : 0,
        last_page: personalRead ? personalRead.last_page : doc.owner_id === viewer.id ? doc.last_page : 1,
        zoom_level: personalRead ? personalRead.zoom_level : doc.zoom_level,
        reader_font_size: personalRead ? personalRead.reader_font_size : doc.reader_font_size,
        view_mode: personalRead ? personalRead.view_mode : doc.view_mode,
      };
    });
  } catch (error) {
    console.error('Database query failed in listDocuments:', error);
    throw new Error('Failed to load documents from storage.', { cause: error });
  }
}

export function getDocumentById(id: string, viewer: PublicUserRow | null = null): DocumentRow | undefined {
  try {
    const stmt = db.prepare(`
      SELECT
        d.*,
        (SELECT COUNT(*) FROM bookmarks b WHERE b.document_id = d.id) AS bookmark_count,
        (SELECT COUNT(DISTINCT dr.reader_key) FROM document_reads dr WHERE dr.document_id = d.id) AS unique_readers,
        (SELECT COALESCE(SUM(dr.total_opens), 0) FROM document_reads dr WHERE dr.document_id = d.id) AS total_opens
      FROM documents d
      WHERE d.id = ?
    `);
    const doc = stmt.get(id) as unknown as DocumentRow | undefined;
    if (!doc) return undefined;

    if (!viewer) return doc;

    const starRow = db
      .prepare('SELECT 1 AS starred FROM user_stars WHERE user_id = ? AND document_id = ?')
      .get(viewer.id, id) as { starred: number } | undefined;
    const readRow = db
      .prepare('SELECT * FROM document_reads WHERE document_id = ? AND reader_key = ?')
      .get(id, `user:${viewer.id}`) as
      | {
          last_page: number;
          zoom_level: number;
          reader_font_size: number;
          view_mode: 'pdf' | 'text';
        }
      | undefined;

    return {
      ...doc,
      is_starred: starRow ? 1 : doc.owner_id === viewer.id ? doc.is_starred : 0,
      last_page: readRow ? readRow.last_page : doc.owner_id === viewer.id ? doc.last_page : 1,
      zoom_level: readRow ? readRow.zoom_level : doc.zoom_level,
      reader_font_size: readRow ? readRow.reader_font_size : doc.reader_font_size,
      view_mode: readRow ? readRow.view_mode : doc.view_mode,
    };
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
  owner_id?: string | null;
  owner_role?: 'system' | UserRole;
  visibility?: DocumentVisibility;
  approval_status?: ApprovalStatus;
  rejection_reason?: string;
  education_board?: string;
  institution_type?: string;
  polytechnic?: string;
  department?: string;
  semester?: string;
  batch?: string;
}): DocumentRow {
  try {
    const now = new Date().toISOString();
    const stmt = db.prepare(`
      INSERT INTO documents (
        id, title, author, category, description, filename,
        file_size, page_count, source_type, source_url, is_starred,
        last_page, zoom_level, reader_font_size, view_mode,
        ai_summary, owner_id, owner_role, visibility, approval_status,
        rejection_reason, education_board, institution_type,
        polytechnic, department, semester, batch,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1.15, 17, 'pdf', NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
      input.owner_id ?? null,
      input.owner_role ?? 'system',
      input.visibility ?? 'public',
      input.approval_status ?? 'approved',
      input.rejection_reason ?? '',
      input.education_board ?? '',
      input.institution_type ?? '',
      input.polytechnic ?? '',
      input.department ?? '',
      input.semester ?? '',
      input.batch ?? '',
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
    description?: string;
    category?: string;
    is_starred?: number;
    last_page?: number;
    page_count?: number;
    zoom_level?: number;
    reader_font_size?: number;
    view_mode?: 'pdf' | 'text';
    ai_summary?: string | null;
    visibility?: DocumentVisibility;
    approval_status?: ApprovalStatus;
    rejection_reason?: string;
    education_board?: string;
    institution_type?: string;
    polytechnic?: string;
    department?: string;
    semester?: string;
    batch?: string;
  }
): DocumentRow | undefined {
  try {
    const existing = getDocumentById(id);
    if (!existing) return undefined;

    const nextTitle = updates.title ?? existing.title;
    const nextDesc = updates.description ?? existing.description;
    const nextCat = updates.category ?? existing.category;
    const nextStarred = updates.is_starred ?? existing.is_starred;
    const nextPageCount = updates.page_count ?? existing.page_count;
    const nextPage = Math.max(1, Math.min(nextPageCount, updates.last_page ?? existing.last_page));
    const nextZoom = updates.zoom_level ?? existing.zoom_level;
    const nextFont = updates.reader_font_size ?? existing.reader_font_size;
    const nextMode = updates.view_mode ?? existing.view_mode;
    const nextSummary = updates.ai_summary !== undefined ? updates.ai_summary : existing.ai_summary;
    const nextVisibility = updates.visibility ?? existing.visibility;
    const nextApproval = updates.approval_status ?? existing.approval_status;
    const nextRejection =
      updates.rejection_reason !== undefined ? updates.rejection_reason : existing.rejection_reason;
    const nextBoard = updates.education_board !== undefined ? updates.education_board : existing.education_board;
    const nextInstType = updates.institution_type !== undefined ? updates.institution_type : existing.institution_type;
    const nextPolytechnic = updates.polytechnic !== undefined ? updates.polytechnic : existing.polytechnic;
    const nextDepartment = updates.department !== undefined ? updates.department : existing.department;
    const nextSemester = updates.semester !== undefined ? updates.semester : existing.semester;
    const nextBatch = updates.batch !== undefined ? updates.batch : existing.batch;
    const now = new Date().toISOString();

    const stmt = db.prepare(`
      UPDATE documents
      SET
        title = ?,
        description = ?,
        category = ?,
        is_starred = ?,
        page_count = ?,
        last_page = ?,
        zoom_level = ?,
        reader_font_size = ?,
        view_mode = ?,
        ai_summary = ?,
        visibility = ?,
        approval_status = ?,
        rejection_reason = ?,
        education_board = ?,
        institution_type = ?,
        polytechnic = ?,
        department = ?,
        semester = ?,
        batch = ?,
        updated_at = ?
      WHERE id = ?
    `);
    stmt.run(
      nextTitle,
      nextDesc,
      nextCat,
      nextStarred,
      nextPageCount,
      nextPage,
      nextZoom,
      nextFont,
      nextMode,
      nextSummary,
      nextVisibility,
      nextApproval,
      nextRejection,
      nextBoard,
      nextInstType,
      nextPolytechnic,
      nextDepartment,
      nextSemester,
      nextBatch,
      now,
      id
    );
    return getDocumentById(id);
  } catch (error) {
    console.error('Database query failed in updateDocument:', error);
    throw new Error('Failed to update document preferences.', { cause: error });
  }
}

export function setUserStar(userId: string, documentId: string, starred: boolean): void {
  if (starred) {
    db.prepare(`
      INSERT INTO user_stars (user_id, document_id, created_at)
      VALUES (?, ?, ?)
      ON CONFLICT(user_id, document_id) DO NOTHING
    `).run(userId, documentId, new Date().toISOString());
  } else {
    db.prepare('DELETE FROM user_stars WHERE user_id = ? AND document_id = ?').run(userId, documentId);
  }
}

export function recordDocumentRead(input: {
  documentId: string;
  readerKey: string;
  userId?: string | null;
  lastPage?: number;
  zoomLevel?: number;
  readerFontSize?: number;
  viewMode?: 'pdf' | 'text';
  incrementOpen?: boolean;
}): void {
  const now = new Date().toISOString();
  const existing = db
    .prepare('SELECT * FROM document_reads WHERE document_id = ? AND reader_key = ?')
    .get(input.documentId, input.readerKey) as
    | {
        last_page: number;
        max_page_reached: number;
        total_opens: number;
        zoom_level: number;
        reader_font_size: number;
        view_mode: 'pdf' | 'text';
      }
    | undefined;

  if (!existing) {
    const initialPage = Math.max(1, input.lastPage ?? 1);
    db.prepare(`
      INSERT INTO document_reads (
        document_id, reader_key, user_id, last_page, max_page_reached,
        total_opens, zoom_level, reader_font_size, view_mode, last_read_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      input.documentId,
      input.readerKey,
      input.userId ?? null,
      initialPage,
      initialPage,
      1,
      input.zoomLevel ?? 1.15,
      input.readerFontSize ?? 17,
      input.viewMode ?? 'pdf',
      now
    );
  } else {
    const nextPage = Math.max(1, input.lastPage ?? existing.last_page);
    const nextMax = Math.max(existing.max_page_reached, nextPage);
    const nextOpens = existing.total_opens + (input.incrementOpen ? 1 : 0);
    db.prepare(`
      UPDATE document_reads
      SET
        user_id = COALESCE(?, user_id),
        last_page = ?,
        max_page_reached = ?,
        total_opens = ?,
        zoom_level = ?,
        reader_font_size = ?,
        view_mode = ?,
        last_read_at = ?
      WHERE document_id = ? AND reader_key = ?
    `).run(
      input.userId ?? null,
      nextPage,
      nextMax,
      nextOpens,
      input.zoomLevel ?? existing.zoom_level,
      input.readerFontSize ?? existing.reader_font_size,
      input.viewMode ?? existing.view_mode,
      now,
      input.documentId,
      input.readerKey
    );
  }

  if (input.userId) {
    touchUserActivity(input.userId);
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

export function getAuthorDashboardData(authorId: string) {
  const books = db
    .prepare(`
      SELECT
        d.*,
        COUNT(DISTINCT b.id) AS bookmark_count,
        COUNT(DISTINCT dr.reader_key) AS unique_readers,
        COALESCE(SUM(dr.total_opens), 0) AS total_opens,
        COALESCE(
          ROUND(AVG(CASE WHEN d.page_count > 0 THEN (dr.max_page_reached * 100.0 / d.page_count) ELSE 0 END)),
          0
        ) AS avg_progress_pct
      FROM documents d
      LEFT JOIN bookmarks b ON b.document_id = d.id
      LEFT JOIN document_reads dr ON dr.document_id = d.id
      WHERE d.owner_id = ?
      GROUP BY d.id
      ORDER BY d.created_at DESC
    `)
    .all(authorId) as unknown as DocumentRow[];

  const recentReaders = db
    .prepare(`
      SELECT
        dr.document_id,
        d.title AS document_title,
        COALESCE(u.name, 'Guest Reader') AS reader_name,
        COALESCE(u.education_board, '') AS education_board,
        COALESCE(u.institution_type, '') AS institution_type,
        COALESCE(u.polytechnic, '') AS polytechnic,
        COALESCE(u.semester, '') AS semester,
        dr.last_page,
        dr.max_page_reached,
        d.page_count,
        dr.last_read_at
      FROM document_reads dr
      JOIN documents d ON d.id = dr.document_id
      LEFT JOIN users u ON u.id = dr.user_id
      WHERE d.owner_id = ?
      ORDER BY dr.last_read_at DESC
      LIMIT 25
    `)
    .all(authorId) as Array<{
    document_id: string;
    document_title: string;
    reader_name: string;
    education_board: string;
    institution_type: string;
    polytechnic: string;
    semester: string;
    last_page: number;
    max_page_reached: number;
    page_count: number;
    last_read_at: string;
  }>;

  const uniqueReaderSet = db
    .prepare(`
      SELECT COUNT(DISTINCT dr.reader_key) AS cnt
      FROM document_reads dr
      JOIN documents d ON d.id = dr.document_id
      WHERE d.owner_id = ?
    `)
    .get(authorId) as { cnt: number } | undefined;

  const totalOpens = books.reduce((sum, b) => sum + Number(b.total_opens ?? 0), 0);
  const booksWithReaders = books.filter((b) => Number(b.unique_readers ?? 0) > 0);
  const avgProgressPct =
    booksWithReaders.length > 0
      ? Math.round(
          booksWithReaders.reduce((sum, b) => sum + Number(b.avg_progress_pct ?? 0), 0) /
            booksWithReaders.length
        )
      : 0;

  return {
    summary: {
      totalBooks: books.length,
      approvedBooks: books.filter((b) => b.approval_status === 'approved').length,
      pendingBooks: books.filter((b) => b.approval_status === 'pending').length,
      rejectedBooks: books.filter((b) => b.approval_status === 'rejected').length,
      totalReaders: Number(uniqueReaderSet?.cnt ?? 0),
      totalOpens,
      avgProgressPct,
    },
    books,
    recentReaders,
  };
}

export function getAdminDashboardData() {
  const users = db
    .prepare(`
      SELECT
        u.id,
        u.name,
        u.email,
        u.role,
        u.education_board,
        u.institution_type,
        u.polytechnic,
        u.department,
        u.semester,
        u.batch,
        u.created_at,
        u.last_active_at,
        COUNT(DISTINCT dr.document_id) AS books_read_count,
        COALESCE(SUM(dr.max_page_reached), 0) AS pages_read_total,
        (SELECT COUNT(*) FROM documents d WHERE d.owner_id = u.id) AS uploaded_books_count
      FROM users u
      LEFT JOIN document_reads dr ON dr.user_id = u.id
      WHERE u.role = 'user'
      GROUP BY u.id
      ORDER BY u.last_active_at DESC
    `)
    .all() as Array<Record<string, unknown>>;

  const authors = db
    .prepare(`
      SELECT
        u.id,
        u.name,
        u.email,
        u.bio,
        u.created_at,
        COUNT(DISTINCT d.id) AS total_books,
        COUNT(DISTINCT CASE WHEN d.approval_status = 'approved' THEN d.id END) AS approved_books,
        COUNT(DISTINCT CASE WHEN d.approval_status = 'pending' THEN d.id END) AS pending_books,
        COUNT(DISTINCT CASE WHEN d.approval_status = 'rejected' THEN d.id END) AS rejected_books,
        COUNT(DISTINCT dr.reader_key) AS total_readers,
        COALESCE(SUM(dr.total_opens), 0) AS total_opens
      FROM users u
      LEFT JOIN documents d ON d.owner_id = u.id
      LEFT JOIN document_reads dr ON dr.document_id = d.id
      WHERE u.role = 'author'
      GROUP BY u.id
      ORDER BY u.created_at DESC
    `)
    .all() as Array<Record<string, unknown>>;

  const allBooks = db
    .prepare(`
      SELECT
        d.*,
        COUNT(DISTINCT b.id) AS bookmark_count,
        COUNT(DISTINCT dr.reader_key) AS unique_readers,
        COALESCE(SUM(dr.total_opens), 0) AS total_opens,
        COALESCE(
          ROUND(AVG(CASE WHEN d.page_count > 0 THEN (dr.max_page_reached * 100.0 / d.page_count) ELSE 0 END)),
          0
        ) AS avg_progress_pct
      FROM documents d
      LEFT JOIN bookmarks b ON b.document_id = d.id
      LEFT JOIN document_reads dr ON dr.document_id = d.id
      GROUP BY d.id
      ORDER BY
        CASE WHEN d.approval_status = 'pending' THEN 0 ELSE 1 END,
        d.created_at DESC
    `)
    .all() as unknown as DocumentRow[];

  const pendingBooks = allBooks.filter((b) => b.approval_status === 'pending');

  const activeReadersRow = db
    .prepare('SELECT COUNT(DISTINCT reader_key) AS cnt, COALESCE(SUM(total_opens), 0) AS opens FROM document_reads')
    .get() as { cnt: number; opens: number } | undefined;

  const recentActivity = db
    .prepare(`
      SELECT
        dr.document_id,
        d.title AS document_title,
        COALESCE(u.name, 'Guest Reader') AS reader_name,
        COALESCE(u.role, 'guest') AS reader_role,
        COALESCE(u.education_board, '') AS education_board,
        COALESCE(u.polytechnic, '') AS polytechnic,
        COALESCE(u.semester, '') AS semester,
        dr.last_page,
        d.page_count,
        dr.last_read_at
      FROM document_reads dr
      JOIN documents d ON d.id = dr.document_id
      LEFT JOIN users u ON u.id = dr.user_id
      ORDER BY dr.last_read_at DESC
      LIMIT 30
    `)
    .all() as Array<Record<string, unknown>>;

  return {
    metrics: {
      totalUsers: users.length,
      totalAuthors: authors.length,
      totalDocuments: allBooks.length,
      pendingApprovals: pendingBooks.length,
      activeReaders: Number(activeReadersRow?.cnt ?? 0),
      totalReadOpens: Number(activeReadersRow?.opens ?? 0),
      publicUserBooks: allBooks.filter((b) => b.owner_role === 'user' && b.visibility === 'public').length,
    },
    pendingBooks,
    users,
    authors,
    allBooks,
    recentActivity,
  };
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

export function getBookmarkById(bookmarkId: string): BookmarkRow | undefined {
  return db.prepare('SELECT * FROM bookmarks WHERE id = ?').get(bookmarkId) as unknown as
    | BookmarkRow
    | undefined;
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
    const existing = getBookmarkById(bookmarkId);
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
    return getBookmarkById(bookmarkId);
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

export function getHighlightById(highlightId: string): HighlightRow | undefined {
  return db.prepare('SELECT * FROM highlights WHERE id = ?').get(highlightId) as unknown as
    | HighlightRow
    | undefined;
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
    return getHighlightById(input.id)!;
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
    const existing = getHighlightById(highlightId);
    if (!existing) return undefined;

    const stmt = db.prepare('UPDATE highlights SET color = ?, style_type = ? WHERE id = ?');
    stmt.run(updates.color ?? existing.color, updates.style_type ?? existing.style_type, highlightId);
    return getHighlightById(highlightId);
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
