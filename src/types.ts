export type LangCode = 'en' | 'bn';
export type ViewMode = 'pdf' | 'text';
export type PaperTone = 'paper' | 'sepia' | 'night';
export type BookmarkColor = 'indigo' | 'amber' | 'emerald' | 'rose';
export type NavSection = 'library' | 'bookmarked' | 'catalog';

export interface SuggestedBookmark {
  page: number;
  title: string;
  reason: string;
}

export interface AiAnalysisResult {
  summary: string;
  keyTakeaways: string[];
  suggestedBookmarks: SuggestedBookmark[];
  readingTimeMinutes: number;
}

export interface PdfDocumentRecord {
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
  view_mode: ViewMode;
  ai_summary: string | null;
  created_at: string;
  updated_at: string;
  bookmark_count?: number;
}

export interface BookmarkRecord {
  id: string;
  document_id: string;
  page_number: number;
  label: string;
  note: string;
  color: BookmarkColor;
  created_at: string;
}

export interface AiMessageRecord {
  id: string;
  document_id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

export interface ExtractedPageText {
  pageNumber: number;
  paragraphs: string[];
  rawText: string;
}

export interface OutlineNode {
  title: string;
  pageNumber: number | null;
  items: OutlineNode[];
}

export interface HighlightRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type HighlightStyleType = 'highlight' | 'text';

export interface HighlightRecord {
  id: string;
  document_id: string;
  page_number: number;
  selected_text: string;
  color: string;
  style_type?: HighlightStyleType;
  rects_json: string;
  created_at: string;
}
