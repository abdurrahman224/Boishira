export type LangCode = 'en' | 'bn';
export type ViewMode = 'pdf' | 'text';
export type PaperTone = 'paper' | 'sepia' | 'night';
export type BookmarkColor = 'indigo' | 'amber' | 'emerald' | 'rose';
export type NavSection = 'library' | 'bookmarked' | 'catalog' | 'author' | 'admin' | 'account';

export type UserRole = 'user' | 'author' | 'admin';
export type DocumentVisibility = 'public' | 'private';
export type ApprovalStatus = 'approved' | 'pending' | 'rejected';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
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

export interface AuthorDashboardData {
  summary: {
    totalBooks: number;
    approvedBooks: number;
    pendingBooks: number;
    rejectedBooks: number;
    totalReaders: number;
    totalOpens: number;
    avgProgressPct: number;
  };
  books: PdfDocumentRecord[];
  recentReaders: Array<{
    document_id: string;
    document_title: string;
    reader_name: string;
    education_board?: string;
    institution_type?: string;
    polytechnic: string;
    semester: string;
    last_page: number;
    max_page_reached: number;
    page_count: number;
    last_read_at: string;
  }>;
}

export interface AdminUserSummary {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  education_board?: string;
  institution_type?: string;
  polytechnic: string;
  department: string;
  semester: string;
  batch: string;
  books_read_count: number;
  pages_read_total: number;
  uploaded_books_count: number;
  created_at: string;
  last_active_at: string;
}

export interface AdminAuthorSummary {
  id: string;
  name: string;
  email: string;
  bio: string;
  total_books: number;
  approved_books: number;
  pending_books: number;
  rejected_books: number;
  total_readers: number;
  total_opens: number;
  created_at: string;
}

export interface AdminDashboardData {
  metrics: {
    totalUsers: number;
    totalAuthors: number;
    totalDocuments: number;
    pendingApprovals: number;
    activeReaders: number;
    totalReadOpens: number;
    publicUserBooks: number;
  };
  pendingBooks: PdfDocumentRecord[];
  users: AdminUserSummary[];
  authors: AdminAuthorSummary[];
  allBooks: PdfDocumentRecord[];
  recentActivity: Array<{
    document_id: string;
    document_title: string;
    reader_name: string;
    reader_role: string;
    education_board?: string;
    polytechnic: string;
    semester: string;
    last_page: number;
    page_count: number;
    last_read_at: string;
  }>;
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
