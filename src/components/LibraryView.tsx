import { useRef, useState } from 'react';
import {
  Bookmark,
  FileText,
  Globe,
  ImagePlus,
  Link2,
  Moon,
  Search,
  Star,
  Sun,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { COPY } from '../i18n';
import type { LangCode, NavSection, PdfDocumentRecord } from '../types';

interface LibraryViewProps {
  lang: LangCode;
  darkMode: boolean;
  activeNav: NavSection;
  documents: PdfDocumentRecord[];
  loading: boolean;
  searchQuery: string;
  selectedCategory: string;
  onSearchChange: (q: string) => void;
  onSelectCategory: (cat: string) => void;
  onToggleLang: () => void;
  onToggleDarkMode: () => void;
  onOpenDocument: (doc: PdfDocumentRecord) => void;
  onRenameDocument: (doc: PdfDocumentRecord, title: string) => Promise<void>;
  onToggleStar: (doc: PdfDocumentRecord) => Promise<void>;
  onDeleteDocument: (doc: PdfDocumentRecord) => Promise<void>;
  onUploadFile: (file: File) => Promise<void>;
  onOpenImagesModal: (files?: File[]) => void;
  onOpenImportUrl: () => void;
}

const BOOK_CLOTH_PALETTE: Record<string, string> = {
  Technology: 'bg-[#234E3E]',
  Engineering: 'bg-[#243B53]',
  Literature: 'bg-[#6E2C36]',
  Science: 'bg-[#5B4636]',
  Uploaded: 'bg-[#383A4E]',
};

export function LibraryView({
  lang,
  darkMode,
  activeNav,
  documents,
  loading,
  searchQuery,
  selectedCategory,
  onSearchChange,
  onSelectCategory,
  onToggleLang,
  onToggleDarkMode,
  onOpenDocument,
  onRenameDocument,
  onToggleStar,
  onDeleteDocument,
  onUploadFile,
  onOpenImagesModal,
  onOpenImportUrl,
}: LibraryViewProps) {
  const t = COPY[lang];
  const [isDragging, setIsDragging] = useState(false);
  const [editingDocId, setEditingDocId] = useState<string | null>(null);
  const [titleDraft, setTitleDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const titleClickTimerRef = useRef<number | null>(null);

  const commitRename = async (doc: PdfDocumentRecord) => {
    const trimmed = titleDraft.trim();
    setEditingDocId(null);
    if (!trimmed || trimmed === doc.title) return;
    await onRenameDocument(doc, trimmed.slice(0, 180));
  };

  const filters = [
    { key: 'All', label: t.allCategories },
    { key: 'Uploaded', label: t.uploadedCategory },
    { key: 'Bookmarked', label: t.bookmarkedCategory },
    { key: 'Free', label: t.freeCategory },
  ];

  const handleDrop = async (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files ?? []);
    if (files.length === 0) return;

    const imageFiles = files.filter(
      (f) => f.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|avif)$/i.test(f.name)
    );
    if (imageFiles.length > 0 && !files[0].name.toLowerCase().endsWith('.pdf')) {
      onOpenImagesModal(imageFiles);
      return;
    }

    await onUploadFile(files[0]);
  };

  const showEmptyBookmarked = activeNav === 'bookmarked' || selectedCategory === 'Bookmarked';
  const showEmptyUploaded = selectedCategory === 'Uploaded';

  const uploadedDocs = documents.filter((d) => d.source_type !== 'library');
  const libraryDocs = documents.filter((d) => d.source_type === 'library');
  const splitBySection =
    selectedCategory === 'All' &&
    activeNav === 'library' &&
    uploadedDocs.length > 0 &&
    libraryDocs.length > 0;

  const renderBookCard = (doc: PdfDocumentRecord) => {
    const clothClass = BOOK_CLOTH_PALETTE[doc.category] ?? 'bg-[#383A4E]';
    const bookmarkCount = Number(doc.bookmark_count ?? 0);
    const totalPages = Math.max(1, doc.page_count || 1);
    const currentReadPage = Math.max(1, Math.min(totalPages, doc.last_page || 1));
    const readPct = Math.min(100, Math.round((currentReadPage / totalPages) * 100));
    const isConfirmingDelete = confirmDeleteId === doc.id;

    return (
      <article
        key={doc.id}
        className="group flex flex-col overflow-hidden rounded-xl border border-[#E5DFD3] bg-[#FCFBF8] transition-colors hover:border-[#C8BFA8] dark:border-[#2E2A24] dark:bg-[#1C1A17] dark:hover:border-[#4A4338]"
      >
        {/* Clothbound Book Cover */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => {
            if (editingDocId === doc.id) return;
            onOpenDocument(doc);
          }}
          onKeyDown={(e) => {
            if (editingDocId === doc.id) return;
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpenDocument(doc);
            }
          }}
          className={`relative flex h-48 w-full flex-col justify-between p-5 text-left text-[#FAF7F2] transition-opacity hover:opacity-95 cursor-pointer ${clothClass}`}
        >
          <div className="flex items-center justify-between text-[11px] font-medium opacity-80">
            <span>{doc.category}</span>
            <span className="font-mono-tabular">
              {doc.page_count} {t.pagesLabel}
            </span>
          </div>

          <div>
            {editingDocId === doc.id ? (
              <input
                type="text"
                autoFocus
                value={titleDraft}
                onFocus={(e) => e.currentTarget.select()}
                onClick={(e) => e.stopPropagation()}
                onDoubleClick={(e) => e.stopPropagation()}
                onChange={(e) => setTitleDraft(e.target.value)}
                onBlur={() => void commitRename(doc)}
                onKeyDown={(e) => {
                  e.stopPropagation();
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void commitRename(doc);
                  } else if (e.key === 'Escape') {
                    setEditingDocId(null);
                  }
                }}
                className="font-reader-serif w-full rounded bg-white/95 px-2 py-1 text-base font-semibold text-[#1E1B18] focus:outline-none"
              />
            ) : (
              <h3
                title={t.doubleClickToRename}
                onClick={(e) => {
                  e.stopPropagation();
                  if (titleClickTimerRef.current) {
                    window.clearTimeout(titleClickTimerRef.current);
                  }
                  titleClickTimerRef.current = window.setTimeout(() => {
                    titleClickTimerRef.current = null;
                    onOpenDocument(doc);
                  }, 220);
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  if (titleClickTimerRef.current) {
                    window.clearTimeout(titleClickTimerRef.current);
                    titleClickTimerRef.current = null;
                  }
                  setEditingDocId(doc.id);
                  setTitleDraft(doc.title);
                }}
                className="font-reader-serif line-clamp-3 cursor-text text-lg leading-snug font-semibold text-balance hover:underline hover:decoration-white/40"
              >
                {doc.title}
              </h3>
            )}
            <p className="mt-2 truncate text-xs opacity-80">{doc.author}</p>
          </div>

          {/* Reading progress bar on bottom edge of cover */}
          <div className="absolute right-0 bottom-0 left-0 h-1 bg-black/20">
            <div
              style={{ width: `${readPct}%` }}
              className="h-full bg-[#F59E0B] transition-all"
            />
          </div>
        </div>

        {/* Reading Progress & Actions Footer */}
        <div className="flex items-center justify-between gap-2 px-4 py-3 text-xs text-[#6E675F] dark:text-[#A8A095]">
          <div className="flex min-w-0 items-center gap-2.5 font-mono-tabular">
            <span className="truncate" title={`${t.readProgressLabel}: ${currentReadPage}/${totalPages}`}>
              {t.readProgressLabel}: {currentReadPage}/{totalPages} ({readPct}%)
            </span>
            {bookmarkCount > 0 && (
              <span className="inline-flex shrink-0 items-center gap-1 text-[#B45309] dark:text-amber-400">
                <Bookmark className="h-3 w-3" fill="currentColor" />
                <span>{bookmarkCount}</span>
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {isConfirmingDelete ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDeleteId(null);
                    void onDeleteDocument(doc);
                  }}
                  className="rounded bg-red-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-red-700 cursor-pointer"
                >
                  {t.confirmDelete}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(null)}
                  aria-label={t.cancel}
                  className="flex h-6 w-6 items-center justify-center rounded text-[#6E675F] hover:bg-[#EFECE4] dark:hover:bg-[#2A2620] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => void onToggleStar(doc)}
                  aria-label={doc.is_starred ? t.bookmarkedPdf : t.bookmarkPdf}
                  title={doc.is_starred ? t.bookmarkedPdf : t.bookmarkPdf}
                  className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors cursor-pointer ${
                    doc.is_starred
                      ? 'text-[#B45309] dark:text-amber-400'
                      : 'text-[#8A8277] hover:bg-[#EFECE4] hover:text-[#1E1B18] dark:hover:bg-[#2A2620] dark:hover:text-[#EFECE6]'
                  }`}
                >
                  <Star className="h-3.5 w-3.5" fill={doc.is_starred ? 'currentColor' : 'none'} />
                </button>

                {doc.source_type !== 'library' && (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(doc.id)}
                    aria-label={t.deletePdf}
                    title={t.deletePdf}
                    className="flex h-7 w-7 items-center justify-center rounded-md text-[#8A8277] transition-colors hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/30 dark:hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </article>
    );
  };

  return (
    <main
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget.contains(e.relatedTarget as Node)) return;
        setIsDragging(false);
      }}
      onDrop={handleDrop}
      className="relative mx-auto min-h-[calc(100vh-3.5rem)] max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8"
    >
      {/* Drag-and-drop overlay (only visible while dragging a file) */}
      {isDragging && (
        <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-[#1E1B18]/40 backdrop-blur-xs">
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-[#FCFBF8] bg-[#234E3E] px-10 py-8 text-[#FCFBF8] shadow-xl">
            <UploadCloud className="h-8 w-8" />
            <p className="text-sm font-semibold">{t.dropOverlay}</p>
          </div>
        </div>
      )}

      {/* Minimal Toolbar */}
      <section className="flex flex-col gap-3 border-b border-[#E5DFD3] pb-5 dark:border-[#2E2A24] sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#6E675F]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="h-9 w-full rounded-lg border border-[#E5DFD3] bg-[#FCFBF8] pr-3 pl-9 text-xs text-[#1E1B18] placeholder:text-[#8A8277] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#1C1A17] dark:text-[#EFECE6]"
            />
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-[#EBE6DC] p-1 dark:bg-[#23201B]">
            {filters.map((f) => {
              const active = selectedCategory === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => onSelectCategory(f.key)}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#FCFBF8] text-[#1E1B18] shadow-xs dark:bg-[#322E27] dark:text-[#EFECE6]'
                      : 'text-[#6E675F] hover:text-[#1E1B18] dark:text-[#A8A095] dark:hover:text-[#EFECE6]'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenImagesModal()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#234E3E]/30 bg-[#EEF4F0] px-3 text-xs font-semibold text-[#234E3E] transition-colors hover:bg-[#DDEAE2] dark:border-[#3D7A62]/50 dark:bg-[#1E2E26] dark:text-[#6EE7B7] whitespace-nowrap cursor-pointer"
          >
            <ImagePlus className="h-3.5 w-3.5" />
            <span>{t.imagesToBook}</span>
          </button>

          <button
            type="button"
            onClick={onOpenImportUrl}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E5DFD3] bg-[#FCFBF8] px-3 text-xs font-medium text-[#1E1B18] transition-colors hover:bg-[#EFECE4] dark:border-[#2E2A24] dark:bg-[#1C1A17] dark:text-[#EFECE6] dark:hover:bg-[#27231E] whitespace-nowrap cursor-pointer"
          >
            <Link2 className="h-3.5 w-3.5 text-[#6E675F]" />
            <span>{t.importUrl}</span>
          </button>

          <button
            type="button"
            onClick={onToggleLang}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E5DFD3] bg-[#FCFBF8] px-3 text-xs font-medium text-[#1E1B18] transition-colors hover:bg-[#EFECE4] dark:border-[#2E2A24] dark:bg-[#1C1A17] dark:text-[#EFECE6] dark:hover:bg-[#27231E] whitespace-nowrap cursor-pointer"
          >
            <Globe className="h-3.5 w-3.5 text-[#6E675F]" />
            <span>{lang === 'en' ? 'বাংলা' : 'EN'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label="Toggle color theme"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5DFD3] bg-[#FCFBF8] text-[#1E1B18] transition-colors hover:bg-[#EFECE4] dark:border-[#2E2A24] dark:bg-[#1C1A17] dark:text-[#EFECE6] dark:hover:bg-[#27231E] cursor-pointer"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </section>

      {/* Book Grid */}
      <section className="mt-7 space-y-8">
        {loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-64 animate-pulse rounded-xl border border-[#E5DFD3] bg-[#FCFBF8] dark:border-[#2E2A24] dark:bg-[#1C1A17]"
              />
            ))}
          </div>
        ) : documents.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-[#E5DFD3] bg-[#FCFBF8] px-6 py-16 text-center dark:border-[#2E2A24] dark:bg-[#1C1A17]">
            <FileText className="h-8 w-8 text-[#8A8277]" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-[#1E1B18] dark:text-[#EFECE6]">
              {showEmptyBookmarked
                ? t.emptyBookmarkedTitle
                : showEmptyUploaded
                  ? t.emptyUploadedTitle
                  : t.emptyLibraryTitle}
            </p>
          </div>
        ) : splitBySection ? (
          <>
            <div>
              <h2 className="mb-3.5 text-xs font-semibold tracking-wide text-[#6E675F] uppercase dark:text-[#A8A095]">
                {t.uploadedSectionTitle} ({uploadedDocs.length})
              </h2>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {uploadedDocs.map(renderBookCard)}
              </div>
            </div>

            <div>
              <h2 className="mb-3.5 text-xs font-semibold tracking-wide text-[#6E675F] uppercase dark:text-[#A8A095]">
                {t.freeCatalogTitle} ({libraryDocs.length})
              </h2>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {libraryDocs.map(renderBookCard)}
              </div>
            </div>
          </>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {documents.map(renderBookCard)}
          </div>
        )}
      </section>
    </main>
  );
}
