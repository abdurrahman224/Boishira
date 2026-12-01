import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Camera,
  Check,
  FileText,
  Globe,
  GraduationCap,
  ImagePlus,
  Layers,
  Link2,
  Lock,
  LogIn,
  Moon,
  PenTool,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Trash2,
  Upload,
  UploadCloud,
  User,
  X,
} from 'lucide-react';
import {
  BATCH_OPTIONS,
  DEPARTMENT_OPTIONS,
  EDUCATION_BOARDS,
  INSTITUTION_TYPES,
  SEMESTER_OPTIONS,
  formatBoardName,
  getAcademicMatchScore,
  getSemestersForInstitutionType,
  type AcademicProfile,
} from '../constants/academics';
import { COPY } from '../i18n';
import { SearchableInstitutionSelect } from './SearchableInstitutionSelect';
import type { LangCode, NavSection, PdfDocumentRecord, UserProfile } from '../types';

interface LibraryViewProps {
  lang: LangCode;
  darkMode: boolean;
  activeNav: NavSection;
  user: UserProfile | null;
  documents: PdfDocumentRecord[];
  loading: boolean;
  searchQuery: string;
  selectedCategory: string;
  onSearchChange: (q: string) => void;
  onSelectCategory: (cat: string) => void;
  onSelectNav: (nav: NavSection) => void;
  onToggleLang: () => void;
  onToggleDarkMode: () => void;
  onOpenAuth: () => void;
  onSaveAcademicProfile: (profile: AcademicProfile) => Promise<void>;
  onOpenDocument: (doc: PdfDocumentRecord) => void;
  onRenameDocument: (doc: PdfDocumentRecord, title: string) => Promise<void>;
  onToggleStar: (doc: PdfDocumentRecord) => Promise<void>;
  onToggleVisibility: (doc: PdfDocumentRecord) => Promise<void>;
  onDeleteDocument: (doc: PdfDocumentRecord) => Promise<void>;
  onUploadFile: (file: File) => void;
  onTriggerUpload: () => void;
  onOpenImagesModal: (files?: File[], mode?: 'upload' | 'camera') => void;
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
  user,
  documents,
  loading,
  searchQuery,
  selectedCategory,
  onSearchChange,
  onSelectCategory,
  onSelectNav,
  onToggleLang,
  onToggleDarkMode,
  onOpenAuth,
  onSaveAcademicProfile,
  onOpenDocument,
  onRenameDocument,
  onToggleStar,
  onToggleVisibility,
  onDeleteDocument,
  onUploadFile,
  onTriggerUpload,
  onOpenImagesModal,
  onOpenImportUrl,
}: LibraryViewProps) {
  const t = COPY[lang];
  const [isDragging, setIsDragging] = useState(false);
  const [editingDocId, setEditingDocId] = useState<string | null>(null);
  const [titleDraft, setTitleDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savedProfileFlash, setSavedProfileFlash] = useState(false);
  const [groupBySemester, setGroupBySemester] = useState(false);
  const [activeSemesterTab, setActiveSemesterTab] = useState('');
  const titleClickTimerRef = useRef<number | null>(null);

  const [academicFilter, setAcademicFilter] = useState<AcademicProfile>({
    education_board: user?.education_board || '',
    institution_type: user?.institution_type || '',
    polytechnic: user?.polytechnic || '',
    department: user?.department || '',
    semester: user?.semester || '',
    batch: user?.batch || '',
  });

  useEffect(() => {
    setAcademicFilter({
      education_board: user?.education_board || '',
      institution_type: user?.institution_type || '',
      polytechnic: user?.polytechnic || '',
      department: user?.department || '',
      semester: user?.semester || '',
      batch: user?.batch || '',
    });
  }, [
    user?.id,
    user?.education_board,
    user?.institution_type,
    user?.polytechnic,
    user?.department,
    user?.semester,
    user?.batch,
  ]);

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

  const handleDrop = (e: React.DragEvent<HTMLElement>) => {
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

    onUploadFile(files[0]);
  };

  const showEmptyBookmarked = activeNav === 'bookmarked' || selectedCategory === 'Bookmarked';
  const showEmptyUploaded = selectedCategory === 'Uploaded';
  const inFreeCatalogView = activeNav === 'catalog' || selectedCategory === 'Free';

  const hasActiveAcademicProfile = Boolean(
    academicFilter.education_board ||
      academicFilter.polytechnic ||
      academicFilter.department ||
      academicFilter.semester ||
      academicFilter.batch
  );

  const profileDirty = Boolean(
    user &&
      ((academicFilter.education_board || '') !== (user.education_board || '') ||
        (academicFilter.institution_type || '') !== (user.institution_type || '') ||
        academicFilter.polytechnic !== (user.polytechnic || '') ||
        academicFilter.department !== (user.department || '') ||
        academicFilter.semester !== (user.semester || '') ||
        academicFilter.batch !== (user.batch || ''))
  );

  const availableSemesters = useMemo(
    () => getSemestersForInstitutionType(academicFilter.institution_type),
    [academicFilter.institution_type]
  );

  const visibleDocuments = useMemo(() => {
    let list = documents;
    if (academicFilter.education_board && inFreeCatalogView) {
      // Do not hide non-board books completely when browsing All, but in Free Catalog let board filter highlight + optional semester tab filter narrow cleanly
    }
    if (activeSemesterTab) {
      list = list.filter((d) => d.semester === activeSemesterTab);
    }
    return list;
  }, [documents, activeSemesterTab, academicFilter.education_board, inFreeCatalogView]);

  const semesterGroups = useMemo(() => {
    const map = new Map<string, PdfDocumentRecord[]>();
    for (const d of visibleDocuments) {
      const key = d.semester?.trim() || '__unspecified__';
      const arr = map.get(key) ?? [];
      arr.push(d);
      map.set(key, arr);
    }
    const orderIndex = new Map<string, number>(
      SEMESTER_OPTIONS.map((sem, idx) => [sem, idx])
    );
    return Array.from(map.entries()).sort(([a], [b]) => {
      if (a === '__unspecified__') return 1;
      if (b === '__unspecified__') return -1;
      const idxA = orderIndex.get(a) ?? 999;
      const idxB = orderIndex.get(b) ?? 999;
      if (idxA !== idxB) return idxA - idxB;
      return a.localeCompare(b);
    });
  }, [visibleDocuments]);

  const handleSaveAcademic = async () => {
    if (!user) return;
    setSavingProfile(true);
    try {
      await onSaveAcademicProfile(academicFilter);
      setSavedProfileFlash(true);
      window.setTimeout(() => setSavedProfileFlash(false), 2200);
    } finally {
      setSavingProfile(false);
    }
  };

  const suggestedMatches = useMemo(() => {
    if (!hasActiveAcademicProfile) return [];
    const results: Array<{
      doc: PdfDocumentRecord;
      score: number;
      reasons: Array<'sameBatchSemester' | 'samePolytechnic' | 'sameSemester' | 'sameDepartment' | 'sameBoard'>;
    }> = [];

    for (const doc of visibleDocuments) {
      if (doc.visibility !== 'public' || doc.approval_status !== 'approved') continue;
      const { score, reasons } = getAcademicMatchScore(doc, academicFilter);
      if (score > 0) {
        results.push({ doc, score, reasons });
      }
    }
    return results.sort((a, b) => b.score - a.score);
  }, [visibleDocuments, academicFilter, hasActiveAcademicProfile]);

  const suggestedIds = useMemo(
    () => new Set(suggestedMatches.map((m) => m.doc.id)),
    [suggestedMatches]
  );

  const uploadedDocs = visibleDocuments.filter((d) => d.source_type !== 'library');
  const libraryDocs = visibleDocuments.filter((d) => d.source_type === 'library');
  const splitBySection =
    selectedCategory === 'All' &&
    activeNav === 'library' &&
    !groupBySemester &&
    uploadedDocs.length > 0 &&
    libraryDocs.length > 0;

  const canManageDoc = (doc: PdfDocumentRecord): boolean => {
    if (!user) return false;
    if (user.role === 'admin') return true;
    return doc.owner_id !== null && doc.owner_id === user.id;
  };

  const formatMatchReasons = (
    reasons: Array<'sameBatchSemester' | 'samePolytechnic' | 'sameSemester' | 'sameDepartment' | 'sameBoard'>
  ): string => {
    const map = {
      sameBatchSemester: t.matchSameBatchSemester,
      sameSemester: t.matchSameSemester,
      samePolytechnic: t.matchSamePolytechnic,
      sameDepartment: t.matchSameDepartment,
      sameBoard: t.matchSameBoard,
    };
    return reasons.map((r) => map[r]).join(' · ');
  };

  const renderBookCard = (doc: PdfDocumentRecord, matchNote?: string) => {
    const clothClass = BOOK_CLOTH_PALETTE[doc.category] ?? 'bg-[#383A4E]';
    const bookmarkCount = Number(doc.bookmark_count ?? 0);
    const totalPages = Math.max(1, doc.page_count || 1);
    const currentReadPage = Math.max(1, Math.min(totalPages, doc.last_page || 1));
    const readPct = Math.min(100, Math.round((currentReadPage / totalPages) * 100));
    const isConfirmingDelete = confirmDeleteId === doc.id;
    const ownerEditable = canManageDoc(doc);
    const canToggleVis =
      doc.source_type !== 'library' &&
      ownerEditable &&
      (doc.owner_role === 'user' || user?.role === 'admin');

    const boardLabel = doc.education_board ? formatBoardName(doc.education_board, lang) : '';
    const academicLine = [boardLabel, doc.semester, doc.batch, doc.polytechnic]
      .filter(Boolean)
      .join(' · ');
    const visibilityStatusLine =
      doc.source_type === 'library'
        ? t.freeCategory
        : doc.approval_status === 'pending'
        ? t.statusPending
        : doc.approval_status === 'rejected'
        ? t.statusRejected
        : doc.visibility === 'private'
        ? lang === 'bn'
          ? 'প্রাইভেট'
          : 'Private'
        : lang === 'bn'
        ? 'পাবলিক'
        : 'Public';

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
          <div className="flex items-center justify-between gap-2 text-[11px] font-medium opacity-80">
            <span className="truncate">{doc.category}</span>
            <span className="shrink-0 font-mono-tabular">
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
                title={ownerEditable ? t.doubleClickToRename : doc.title}
                onClick={(e) => {
                  e.stopPropagation();
                  if (!ownerEditable) {
                    onOpenDocument(doc);
                    return;
                  }
                  if (titleClickTimerRef.current) {
                    window.clearTimeout(titleClickTimerRef.current);
                  }
                  titleClickTimerRef.current = window.setTimeout(() => {
                    titleClickTimerRef.current = null;
                    onOpenDocument(doc);
                  }, 220);
                }}
                onDoubleClick={(e) => {
                  if (!ownerEditable) return;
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

        {/* Clean unboxed academic & visibility metadata strip */}
        {(academicLine || matchNote || doc.source_type !== 'library') && (
          <div className="border-b border-[#E5DFD3]/70 px-4 py-2 text-[11px] leading-snug text-[#6E675F] dark:border-[#2E2A24]/70 dark:text-[#A8A095]">
            {matchNote && (
              <div className="font-semibold text-[#234E3E] dark:text-[#6EE7B7] truncate">
                {matchNote}
              </div>
            )}
            <div className="truncate">
              <span
                className={
                  doc.approval_status === 'pending'
                    ? 'font-semibold text-[#B45309] dark:text-amber-400'
                    : doc.approval_status === 'rejected'
                    ? 'font-semibold text-red-700 dark:text-red-400'
                    : doc.visibility === 'public'
                    ? 'font-medium text-[#234E3E] dark:text-[#6EE7B7]'
                    : 'font-medium text-[#6E675F] dark:text-[#A8A095]'
                }
              >
                {visibilityStatusLine}
              </span>
              {academicLine ? ` · ${academicLine}` : ''}
            </div>
          </div>
        )}

        {/* Reading Progress & Actions Footer */}
        <div className="flex items-center justify-between gap-2 px-4 py-2.5 text-xs text-[#6E675F] dark:text-[#A8A095]">
          <div className="flex min-w-0 items-center gap-2.5 font-mono-tabular tabular-nums">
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
                {canToggleVis && (
                  <button
                    type="button"
                    onClick={() => void onToggleVisibility(doc)}
                    title={
                      doc.visibility === 'public'
                        ? lang === 'bn'
                          ? 'প্রাইভেট করুন'
                          : 'Make Private'
                        : lang === 'bn'
                        ? 'পাবলিক করুন'
                        : 'Make Public'
                    }
                    aria-label={doc.visibility === 'public' ? t.visibilityPublic : t.visibilityPrivate}
                    className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors cursor-pointer ${
                      doc.visibility === 'public'
                        ? 'text-[#234E3E] hover:bg-[#EEF4F0] dark:text-[#6EE7B7] dark:hover:bg-[#1E2E26]'
                        : 'text-[#8A8277] hover:bg-[#EFECE4] hover:text-[#1E1B18] dark:hover:bg-[#2A2620]'
                    }`}
                  >
                    {doc.visibility === 'public' ? (
                      <Globe className="h-3.5 w-3.5" />
                    ) : (
                      <Lock className="h-3.5 w-3.5" />
                    )}
                  </button>
                )}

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

                {doc.source_type !== 'library' && ownerEditable && (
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
      {/* Drag-and-drop overlay */}
      {isDragging && (
        <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-[#1E1B18]/40 backdrop-blur-xs">
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-[#FCFBF8] bg-[#234E3E] px-10 py-8 text-[#FCFBF8] shadow-xl">
            <UploadCloud className="h-8 w-8" />
            <p className="text-sm font-semibold">{t.dropOverlay}</p>
          </div>
        </div>
      )}

      {/* Role & Account Context Strip (also handles mobile navigation cleanly) */}
      <section className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5DFD3] bg-[#FCFBF8] px-4 py-3 text-xs dark:border-[#2E2A24] dark:bg-[#1C1A17]">
        {user ? (
          <div className="flex flex-wrap items-center gap-2 text-[#1E1B18] dark:text-[#EFECE6]">
            {user.role === 'admin' ? (
              <ShieldCheck className="h-4 w-4 text-[#234E3E] dark:text-[#6EE7B7]" />
            ) : user.role === 'author' ? (
              <PenTool className="h-4 w-4 text-[#234E3E] dark:text-[#6EE7B7]" />
            ) : (
              <GraduationCap className="h-4 w-4 text-[#234E3E] dark:text-[#6EE7B7]" />
            )}
            <span className="font-semibold">{user.name}</span>
            <span className="text-[#8A8277]">·</span>
            <span className="font-medium text-[#234E3E] dark:text-[#6EE7B7]">
              {user.role === 'admin'
                ? t.roleAdminLabel
                : user.role === 'author'
                ? t.roleAuthorLabel
                : t.roleUserLabel}
            </span>
            {(user.polytechnic || user.semester || user.batch) && (
              <>
                <span className="text-[#8A8277]">·</span>
                <span className="text-[#6E675F] dark:text-[#A8A095]">
                  {[user.polytechnic, user.semester, user.batch].filter(Boolean).join(' · ')}
                </span>
              </>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2 text-[#6E675F] dark:text-[#A8A095]">
            <User className="h-4 w-4 text-[#234E3E] dark:text-[#6EE7B7]" />
            <span>
              {lang === 'bn'
                ? 'শিক্ষার্থী, লেখক (অথর) বা অ্যাডমিন হিসেবে লগইন করে বই আপলোড ও সেমিস্টার সাজেশন ব্যবহার করুন।'
                : 'Sign in as Student, Author, or Admin to upload PDFs, toggle Public/Private books, and manage catalogs.'}
            </span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {user?.role === 'author' && (
            <button
              type="button"
              onClick={() => onSelectNav('author')}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#EEF4F0] px-3 font-semibold text-[#234E3E] hover:bg-[#DDEAE2] dark:bg-[#1E2E26] dark:text-[#6EE7B7] cursor-pointer"
            >
              <PenTool className="h-3.5 w-3.5" />
              <span>{t.navAuthor}</span>
            </button>
          )}
          {user?.role === 'admin' && (
            <button
              type="button"
              onClick={() => onSelectNav('admin')}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#EEF4F0] px-3 font-semibold text-[#234E3E] hover:bg-[#DDEAE2] dark:bg-[#1E2E26] dark:text-[#6EE7B7] cursor-pointer"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{t.navAdmin}</span>
            </button>
          )}
          {user ? (
            <>
              <button
                type="button"
                onClick={onTriggerUpload}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5DFD3] px-3 font-medium text-[#1E1B18] hover:bg-[#EFECE4] md:hidden dark:border-[#2E2A24] dark:text-[#EFECE6] cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{t.uploadPdf}</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectNav('account')}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5DFD3] px-3 font-medium text-[#1E1B18] hover:bg-[#EFECE4] dark:border-[#2E2A24] dark:text-[#EFECE6] dark:hover:bg-[#27231E] cursor-pointer"
              >
                <span>{t.navAccount}</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#234E3E] px-3.5 font-semibold text-[#FCFBF8] hover:bg-[#1B3D30] cursor-pointer"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>{t.signInCta}</span>
            </button>
          )}
        </div>
      </section>

      {/* Main Library Toolbar */}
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

          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#EBE6DC] p-1 dark:bg-[#23201B]">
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
            onClick={() => onOpenImagesModal(undefined, 'camera')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#234E3E] px-3 text-xs font-semibold text-[#FCFBF8] transition-colors hover:bg-[#1B3D30] whitespace-nowrap cursor-pointer"
          >
            <Camera className="h-3.5 w-3.5" />
            <span>{t.cameraToBook}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenImagesModal(undefined, 'upload')}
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

      {/* Bangladesh Education Board / Institution / Department / Semester / Batch Selector */}
      {(inFreeCatalogView || selectedCategory === 'All') && (
        <section className="mt-5 rounded-xl border border-[#E5DFD3] bg-[#FCFBF8] p-4 dark:border-[#2E2A24] dark:bg-[#1C1A17]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1E1B18] dark:text-[#EFECE6]">
              <GraduationCap className="h-4 w-4 text-[#234E3E] dark:text-[#6EE7B7]" />
              <span>{t.academicFilterTitle}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {savedProfileFlash && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#234E3E] dark:text-[#6EE7B7]">
                  <Check className="h-3.5 w-3.5" />
                  {t.accountSavedNotice}
                </span>
              )}
              {user && profileDirty && (
                <button
                  type="button"
                  disabled={savingProfile}
                  onClick={() => void handleSaveAcademic()}
                  className="rounded-lg bg-[#234E3E] px-3 py-1.5 text-[11px] font-semibold text-[#FCFBF8] hover:bg-[#1B3D30] disabled:opacity-60 cursor-pointer"
                >
                  {t.saveAcademicProfile}
                </button>
              )}
              <button
                type="button"
                onClick={() => setGroupBySemester((prev) => !prev)}
                className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-[11px] font-semibold transition-colors cursor-pointer ${
                  groupBySemester
                    ? 'border-[#234E3E] bg-[#234E3E] text-[#FCFBF8]'
                    : 'border-[#E5DFD3] bg-white text-[#1E1B18] hover:bg-[#EFECE4] dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                <span>{t.semesterGroupToggle}</span>
              </button>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            <select
              value={academicFilter.education_board || ''}
              onChange={(e) =>
                setAcademicFilter((p) => ({ ...p, education_board: e.target.value }))
              }
              aria-label={t.educationBoardLabel}
              className="h-9 rounded-lg border border-[#E5DFD3] bg-white px-2.5 text-xs text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
            >
              <option value="">{t.educationBoardLabel}: {t.anyOption}</option>
              {EDUCATION_BOARDS.map((b) => (
                <option key={b.id} value={b.id}>
                  {lang === 'bn' ? b.nameBn : b.nameEn}
                </option>
              ))}
            </select>

            <select
              value={academicFilter.institution_type || ''}
              onChange={(e) => {
                const nextType = e.target.value;
                const allowed = getSemestersForInstitutionType(nextType);
                setAcademicFilter((p) => ({
                  ...p,
                  institution_type: nextType,
                  semester: p.semester && !allowed.includes(p.semester) ? '' : p.semester,
                }));
              }}
              aria-label={t.institutionTypeLabel}
              className="h-9 rounded-lg border border-[#E5DFD3] bg-white px-2.5 text-xs text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
            >
              <option value="">{t.institutionTypeLabel}: {t.anyOption}</option>
              {INSTITUTION_TYPES.map((it) => (
                <option key={it.id} value={it.id}>
                  {lang === 'bn' ? it.nameBn : it.nameEn}
                </option>
              ))}
            </select>

            <SearchableInstitutionSelect
              lang={lang}
              compact
              value={academicFilter.polytechnic}
              boardId={academicFilter.education_board}
              typeId={academicFilter.institution_type}
              onChange={(instName, entry) =>
                setAcademicFilter((p) => ({
                  ...p,
                  polytechnic: instName,
                  education_board:
                    entry && !p.education_board ? entry.boardId : p.education_board,
                  institution_type:
                    entry && !p.institution_type ? entry.type : p.institution_type,
                }))
              }
            />

            <select
              value={academicFilter.department}
              onChange={(e) =>
                setAcademicFilter((p) => ({ ...p, department: e.target.value }))
              }
              aria-label={t.departmentLabel}
              className="h-9 rounded-lg border border-[#E5DFD3] bg-white px-2.5 text-xs text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
            >
              <option value="">{t.departmentLabel}: {t.anyOption}</option>
              {DEPARTMENT_OPTIONS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <select
              value={academicFilter.semester}
              onChange={(e) =>
                setAcademicFilter((p) => ({ ...p, semester: e.target.value }))
              }
              aria-label={t.semesterLabel}
              className="h-9 rounded-lg border border-[#E5DFD3] bg-white px-2.5 text-xs text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
            >
              <option value="">{t.semesterLabel}: {t.anyOption}</option>
              {availableSemesters.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              value={academicFilter.batch}
              onChange={(e) => setAcademicFilter((p) => ({ ...p, batch: e.target.value }))}
              aria-label={t.batchLabel}
              className="h-9 rounded-lg border border-[#E5DFD3] bg-white px-2.5 text-xs text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
            >
              <option value="">{t.batchLabel}: {t.anyOption}</option>
              {BATCH_OPTIONS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          {/* Quick Semester / Class Selector Strip */}
          <div className="mt-3 flex items-center gap-1.5 overflow-x-auto border-t border-[#E5DFD3]/70 pt-3 dark:border-[#2E2A24]/70">
            <button
              type="button"
              onClick={() => setActiveSemesterTab('')}
              className={`shrink-0 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                activeSemesterTab === ''
                  ? 'bg-[#234E3E] text-[#FCFBF8]'
                  : 'bg-[#F6F3EC] text-[#6E675F] hover:text-[#1E1B18] dark:bg-[#151310] dark:text-[#A8A095]'
              }`}
            >
              {t.allSemestersLabel}
            </button>
            {availableSemesters.slice(0, 12).map((sem) => {
              const count = documents.filter((d) => d.semester === sem).length;
              const active = activeSemesterTab === sem;
              return (
                <button
                  key={sem}
                  type="button"
                  onClick={() => setActiveSemesterTab(active ? '' : sem)}
                  className={`shrink-0 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#234E3E] text-[#FCFBF8]'
                      : 'bg-[#F6F3EC] text-[#6E675F] hover:text-[#1E1B18] dark:bg-[#151310] dark:text-[#A8A095]'
                  }`}
                >
                  {sem}
                  {count > 0 ? ` (${count})` : ''}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Book Grid */}
      <section className="mt-7 space-y-9">
        {loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-64 animate-pulse rounded-xl border border-[#E5DFD3] bg-[#FCFBF8] dark:border-[#2E2A24] dark:bg-[#1C1A17]"
              />
            ))}
          </div>
        ) : visibleDocuments.length === 0 ? (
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
        ) : (
          <>
            {/* Cross-Institution Suggested Books Section */}
            {suggestedMatches.length > 0 && (inFreeCatalogView || selectedCategory === 'All') && (
              <div className="rounded-xl border border-[#234E3E]/25 bg-[#EEF4F0]/55 p-5 dark:border-[#3D7A62]/40 dark:bg-[#1E2E26]/40">
                <div className="mb-4">
                  <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-[#234E3E] uppercase dark:text-[#6EE7B7]">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>
                      {t.suggestedBooksTitle} ({suggestedMatches.length})
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#6E675F] dark:text-[#A8A095]">
                    {t.suggestedBooksSubtitle}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                  {suggestedMatches.map((m) =>
                    renderBookCard(m.doc, formatMatchReasons(m.reasons))
                  )}
                </div>
              </div>
            )}

            {groupBySemester ? (
              <div className="space-y-8">
                {semesterGroups.map(([semKey, groupDocs]) => (
                  <div key={semKey}>
                    <div className="mb-3.5 flex items-center justify-between border-b border-[#E5DFD3] pb-2 dark:border-[#2E2A24]">
                      <h2 className="text-xs font-semibold tracking-wide text-[#234E3E] uppercase dark:text-[#6EE7B7]">
                        {semKey === '__unspecified__' ? t.unspecifiedSemesterLabel : semKey} (
                        {groupDocs.length})
                      </h2>
                    </div>
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                      {groupDocs.map((d) => renderBookCard(d))}
                    </div>
                  </div>
                ))}
              </div>
            ) : splitBySection ? (
              <>
                <div>
                  <h2 className="mb-3.5 text-xs font-semibold tracking-wide text-[#6E675F] uppercase dark:text-[#A8A095]">
                    {t.uploadedSectionTitle} ({uploadedDocs.length})
                  </h2>
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                    {uploadedDocs.map((d) => renderBookCard(d))}
                  </div>
                </div>

                <div>
                  <h2 className="mb-3.5 text-xs font-semibold tracking-wide text-[#6E675F] uppercase dark:text-[#A8A095]">
                    {t.freeCatalogTitle} ({libraryDocs.length})
                  </h2>
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                    {libraryDocs.map((d) => renderBookCard(d))}
                  </div>
                </div>
              </>
            ) : (
              <div>
                {inFreeCatalogView && suggestedMatches.length > 0 && (
                  <h2 className="mb-3.5 text-xs font-semibold tracking-wide text-[#6E675F] uppercase dark:text-[#A8A095]">
                    {t.freeCatalogTitle} (
                    {visibleDocuments.filter((d) => !suggestedIds.has(d.id)).length})
                  </h2>
                )}
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                  {(inFreeCatalogView && suggestedMatches.length > 0
                    ? visibleDocuments.filter((d) => !suggestedIds.has(d.id))
                    : visibleDocuments
                  ).map((d) => renderBookCard(d))}
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}
