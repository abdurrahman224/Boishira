import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Baseline,
  Bookmark,
  BookmarkCheck,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Edit3,
  FileText,
  Globe,
  Highlighter,
  List,
  Loader2,
  Minus,
  Moon,
  PanelLeft,
  Plus,
  Search,
  Send,
  Sparkles,
  SquareDashed,
  Star,
  Sun,
  Trash2,
  Type as TypeIcon,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist/types/src/display/api';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { COPY } from '../i18n';
import { apiFetchJson, authFetch, getAuthToken, parseSafeJson } from '../utils/api';
import type {
  AiAnalysisResult,
  AiMessageRecord,
  BookmarkColor,
  BookmarkRecord,
  ExtractedPageText,
  HighlightRecord,
  HighlightRect,
  HighlightStyleType,
  LangCode,
  OutlineNode,
  PaperTone,
  PdfDocumentRecord,
  ViewMode,
} from '../types';
import { BookmarkModal } from './BookmarkModal';
import { PdfPageSurface } from './PdfPageSurface';

GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PdfReaderViewProps {
  lang: LangCode;
  darkMode: boolean;
  document: PdfDocumentRecord;
  initialBookmarks: BookmarkRecord[];
  initialMessages: AiMessageRecord[];
  initialHighlights: HighlightRecord[];
  initialOcrPages?: ExtractedPageText[];
  onBack: () => void;
  onToggleLang: () => void;
  onToggleDarkMode: () => void;
  onUpdateDocument: (id: string, updates: Partial<PdfDocumentRecord>) => Promise<void>;
}

const ZOOM_PRESETS = [0.5, 0.75, 1.0, 1.15, 1.25, 1.5, 1.75, 2.0, 2.5];
const DEFAULT_HIGHLIGHT_COLORS = ['#FDE047', '#86EFAC', '#93C5FD', '#FDA4AF', '#DC2626', '#1D4ED8'];
const HIGHLIGHT_COLORS_STORAGE_KEY = 'openfolio_highlight_colors';

const BOOKMARK_DOT_COLORS: Record<BookmarkColor, string> = {
  indigo: 'bg-[#243B53]',
  amber: 'bg-[#B45309]',
  emerald: 'bg-[#234E3E]',
  rose: 'bg-[#6E2C36]',
};

function loadSavedHighlightColors(): string[] {
  try {
    const raw = localStorage.getItem(HIGHLIGHT_COLORS_STORAGE_KEY);
    if (!raw) return DEFAULT_HIGHLIGHT_COLORS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.filter((c): c is string => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c));
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_HIGHLIGHT_COLORS;
}

function groupTextItemsIntoParagraphs(
  items: Array<{ str: string; transform?: number[]; hasEOL?: boolean }>
): { paragraphs: string[]; rawText: string } {
  const lines: string[] = [];
  let currentLine = '';
  let lastY: number | null = null;

  for (const item of items) {
    const y = item.transform?.[5] ?? null;
    const text = item.str ?? '';
    if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
      if (currentLine.trim()) lines.push(currentLine.trim());
      currentLine = text;
    } else {
      if (currentLine && text && !currentLine.endsWith(' ') && !text.startsWith(' ')) {
        currentLine += ' ';
      }
      currentLine += text;
    }
    if (item.hasEOL) {
      if (currentLine.trim()) lines.push(currentLine.trim());
      currentLine = '';
      lastY = null;
    } else if (y !== null) {
      lastY = y;
    }
  }
  if (currentLine.trim()) lines.push(currentLine.trim());

  const paragraphs: string[] = [];
  let buffer = '';
  for (const line of lines) {
    if (!buffer) {
      buffer = line;
    } else if (/[.!?:।]$/.test(buffer) && line.length > 0 && /^[A-Z0-9"“(\u0980-\u09FF]/.test(line)) {
      paragraphs.push(buffer);
      buffer = line;
    } else {
      buffer += ` ${line}`;
    }
  }
  if (buffer) paragraphs.push(buffer);

  return {
    paragraphs,
    rawText: paragraphs.join('\n\n'),
  };
}

function mergeLineRects(rects: HighlightRect[]): HighlightRect[] {
  if (rects.length <= 1) return rects;
  const sorted = [...rects].sort((a, b) => a.y - b.y || a.x - b.x);
  const merged: HighlightRect[] = [];

  for (const r of sorted) {
    const prev = merged[merged.length - 1];
    if (
      prev &&
      Math.abs(r.y - prev.y) < 0.008 &&
      Math.abs(r.h - prev.h) < 0.012 &&
      r.x <= prev.x + prev.w + 0.015
    ) {
      const right = Math.max(prev.x + prev.w, r.x + r.w);
      const bottom = Math.max(prev.y + prev.h, r.y + r.h);
      prev.x = Math.min(prev.x, r.x);
      prev.y = Math.min(prev.y, r.y);
      prev.w = right - prev.x;
      prev.h = bottom - prev.y;
    } else {
      merged.push({ ...r });
    }
  }
  return merged;
}

function PageThumbnail({
  pdf,
  pageNumber,
  isActive,
  hasBookmark,
  onSelect,
}: {
  pdf: PDFDocumentProxy;
  pageNumber: number;
  isActive: boolean;
  hasBookmark: boolean;
  onSelect: () => void;
}) {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = buttonRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '200px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    let task: RenderTask | null = null;

    pdf
      .getPage(pageNumber)
      .then((page) => {
        if (cancelled || !canvasRef.current) return;
        const viewport = page.getViewport({ scale: 0.35 });
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        canvas.style.width = '100%';
        canvas.style.height = 'auto';
        task = page.render({ canvas, canvasContext: ctx, viewport });
        return task.promise;
      })
      .catch(() => {
        // ignore cancelled
      });

    return () => {
      cancelled = true;
      try {
        task?.cancel();
      } catch {
        // ignore
      }
    };
  }, [pdf, pageNumber, visible]);

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={onSelect}
      className={`flex flex-col items-center rounded-lg border p-2 transition-colors cursor-pointer ${
        isActive
          ? 'border-[#234E3E] bg-[#EEF4F0] dark:border-[#3D7A62] dark:bg-[#1E2E26]'
          : 'border-[#E5DFD3] bg-[#FCFBF8] hover:border-[#C8BFA8] dark:border-[#2E2A24] dark:bg-[#1C1A17]'
      }`}
    >
      <div className="relative min-h-[96px] w-full overflow-hidden rounded border border-[#E5DFD3] bg-white dark:border-[#2E2A24]">
        <canvas ref={canvasRef} className="block w-full" />
        {hasBookmark && (
          <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded bg-[#B45309] text-white">
            <Bookmark className="h-2.5 w-2.5" fill="currentColor" />
          </span>
        )}
      </div>
      <span className="mt-1.5 font-mono-tabular text-[11px] text-[#6E675F] dark:text-[#A8A095]">
        {pageNumber}
      </span>
    </button>
  );
}

export function PdfReaderView({
  lang,
  darkMode,
  document: doc,
  initialBookmarks,
  initialMessages,
  initialHighlights,
  initialOcrPages = [],
  onBack,
  onToggleLang,
  onToggleDarkMode,
  onUpdateDocument,
}: PdfReaderViewProps) {
  const t = COPY[lang];

  const [pdfProxy, setPdfProxy] = useState<PDFDocumentProxy | null>(null);
  const [pdfLoading, setPdfLoading] = useState(true);
  const [pdfLoadProgress, setPdfLoadProgress] = useState<number | null>(null);
  const [pdfError, setPdfError] = useState('');
  const [numPages, setNumPages] = useState(doc.page_count);
  const [currentPage, setCurrentPage] = useState(doc.last_page || 1);
  const [pageInput, setPageInput] = useState(String(doc.last_page || 1));

  const [viewMode, setViewMode] = useState<ViewMode>(doc.view_mode || 'pdf');
  const [zoom, setZoom] = useState<number>(doc.zoom_level || 1.15);
  const [fontSize, setFontSize] = useState<number>(doc.reader_font_size || 17);
  const [paperTone, setPaperTone] = useState<PaperTone>(darkMode ? 'night' : 'paper');

  const [leftOpen, setLeftOpen] = useState(false);
  const [leftTab, setLeftTab] = useState<'bookmarks' | 'highlights' | 'pages' | 'outline'>('bookmarks');
  const [rightOpen, setRightOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const [bookmarks, setBookmarks] = useState<BookmarkRecord[]>(initialBookmarks);
  const [bookmarkModalOpen, setBookmarkModalOpen] = useState(false);
  const [editingBookmark, setEditingBookmark] = useState<BookmarkRecord | null>(null);

  // Highlight state & customizable color palette
  const [highlights, setHighlights] = useState<HighlightRecord[]>(initialHighlights);
  const [highlightColors, setHighlightColors] = useState<string[]>(loadSavedHighlightColors);
  const [activeHighlightColor, setActiveHighlightColor] = useState<string>(
    () => loadSavedHighlightColors()[0] ?? '#FDE047'
  );
  const [activeStyleType, setActiveStyleType] = useState<HighlightStyleType>('highlight');
  const [areaDrawMode, setAreaDrawMode] = useState(false);
  const [defaultPageSize, setDefaultPageSize] = useState<{ width: number; height: number }>({
    width: 612,
    height: 792,
  });
  const [ocrLoadingPage, setOcrLoadingPage] = useState<number | null>(null);
  const [activeHighlightBar, setActiveHighlightBar] = useState<{
    highlightId: string;
    x: number;
    y: number;
  } | null>(null);
  const [pendingSelection, setPendingSelection] = useState<{
    pageNumber: number;
    text: string;
    rects: HighlightRect[];
    x: number;
    y: number;
  } | null>(null);

  const [extractedPages, setExtractedPages] = useState<ExtractedPageText[]>(initialOcrPages);
  const [outline, setOutline] = useState<OutlineNode[]>([]);
  const [copyMenuOpen, setCopyMenuOpen] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [imageTextSheetPage, setImageTextSheetPage] = useState<number | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [searchMatches, setSearchMatches] = useState<number[]>([]);
  const [activeMatchIdx, setActiveMatchIdx] = useState(0);

  const [aiAnalysis, setAiAnalysis] = useState<AiAnalysisResult | null>(() => {
    if (!doc.ai_summary) return null;
    try {
      return JSON.parse(doc.ai_summary) as AiAnalysisResult;
    } catch {
      return null;
    }
  });
  const [aiAnalyzing, setAiAnalyzing] = useState(false);
  const [aiError, setAiError] = useState('');
  const [messages, setMessages] = useState<AiMessageRecord[]>(initialMessages);
  const [question, setQuestion] = useState('');
  const [askingAi, setAskingAi] = useState(false);

  const viewportContainerRef = useRef<HTMLDivElement | null>(null);
  const colorPickerRef = useRef<HTMLInputElement | null>(null);
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null);
  const pinchRef = useRef<{ startDist: number; startZoom: number } | null>(null);
  const swipeRef = useRef<{ x: number; y: number; scrollLeft: number; time: number } | null>(null);
  const programmaticScrollUntilRef = useRef<number>(0);
  const scrollRafRef = useRef<number | null>(null);
  const initialScrollDoneRef = useRef<boolean>(false);
  const prevViewModeRef = useRef<ViewMode>(doc.view_mode || 'pdf');
  const prevZoomRef = useRef<number>(doc.zoom_level || 1.15);
  const pageSizesRef = useRef<Record<number, { width: number; height: number }>>({});
  const initialOcrMapRef = useRef<Map<number, ExtractedPageText>>(
    new Map(initialOcrPages.map((p) => [p.pageNumber, p]))
  );
  const extractedPageSetRef = useRef<Set<number>>(new Set());
  const copyNoticeTimerRef = useRef<number | null>(null);

  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(doc.title);

  useEffect(() => {
    setTitleDraft(doc.title);
  }, [doc.title]);

  const commitTitleRename = useCallback(async () => {
    const trimmed = titleDraft.trim();
    setEditingTitle(false);
    if (!trimmed || trimmed === doc.title) {
      setTitleDraft(doc.title);
      return;
    }
    await onUpdateDocument(doc.id, { title: trimmed.slice(0, 180) });
  }, [doc.id, doc.title, onUpdateDocument, titleDraft]);

  useEffect(() => {
    try {
      localStorage.setItem(HIGHLIGHT_COLORS_STORAGE_KEY, JSON.stringify(highlightColors));
    } catch {
      // ignore
    }
  }, [highlightColors]);

  useEffect(() => {
    setPaperTone((prev) => {
      if (prev === 'sepia') return 'sepia';
      return darkMode ? 'night' : 'paper';
    });
  }, [darkMode]);

  // Isolated PDF-Only Zoom & non-blocking Touch Scroll / Horizontal Page Slide
  useEffect(() => {
    const container = viewportContainerRef.current;
    if (!container) return;

    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        if (viewMode === 'pdf') {
          const delta = e.deltaY < 0 ? 0.1 : -0.1;
          setZoom((z) => Math.max(0.5, Math.min(2.5, Number((z + delta).toFixed(2)))));
        } else {
          const delta = e.deltaY < 0 ? 1 : -1;
          setFontSize((f) => Math.max(13, Math.min(30, f + delta)));
        }
      }
    };

    const getTouchDist = (t1: Touch, t2: Touch) =>
      Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);

    const handleTwoFingerMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && pinchRef.current) {
        e.preventDefault();
        const dist = getTouchDist(e.touches[0], e.touches[1]);
        const ratio = dist / Math.max(1, pinchRef.current.startDist);
        if (viewMode === 'pdf') {
          const nextZoom = Math.max(
            0.5,
            Math.min(2.5, Number((pinchRef.current.startZoom * ratio).toFixed(2)))
          );
          setZoom(nextZoom);
        }
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        swipeRef.current = null;
        pinchRef.current = {
          startDist: getTouchDist(e.touches[0], e.touches[1]),
          startZoom: zoom,
        };
        container.addEventListener('touchmove', handleTwoFingerMove, { passive: false });
      } else if (e.touches.length === 1 && !areaDrawMode) {
        swipeRef.current = {
          x: e.touches[0].clientX,
          y: e.touches[0].clientY,
          scrollLeft: container.scrollLeft,
          time: Date.now(),
        };
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2 && pinchRef.current) {
        pinchRef.current = null;
        container.removeEventListener('touchmove', handleTwoFingerMove);
      }

      const start = swipeRef.current;
      swipeRef.current = null;
      if (!start || e.changedTouches.length !== 1 || areaDrawMode) return;

      const touch = e.changedTouches[0];
      const dx = touch.clientX - start.x;
      const dy = touch.clientY - start.y;
      const elapsed = Date.now() - start.time;
      const canPanHorizontally = container.scrollWidth > container.clientWidth + 8;
      const hasSelection = Boolean(window.getSelection()?.toString().trim());

      // Slide left/right between pages when PDF fits horizontally (or isn't panning)
      if (
        !canPanHorizontally &&
        !hasSelection &&
        elapsed < 500 &&
        Math.abs(dx) > 58 &&
        Math.abs(dx) > Math.abs(dy) * 1.6
      ) {
        const target = dx < 0 ? currentPage + 1 : currentPage - 1;
        const clamped = Math.max(1, Math.min(numPages, target));
        if (clamped !== currentPage) {
          setCurrentPage(clamped);
          setPageInput(String(clamped));
          setActiveHighlightBar(null);
          requestAnimationFrame(() => {
            const pageEl = container.querySelector<HTMLElement>(`[data-reader-page="${clamped}"]`);
            if (pageEl) {
              const cRect = container.getBoundingClientRect();
              const pRect = pageEl.getBoundingClientRect();
              container.scrollTop = Math.max(0, container.scrollTop + (pRect.top - cRect.top) - 16);
            } else if (clamped <= 1) {
              container.scrollTop = 0;
            }
          });
        }
      }
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    container.addEventListener('touchstart', handleTouchStart, { passive: true });
    container.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      container.removeEventListener('wheel', handleWheel);
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchmove', handleTwoFingerMove);
      container.removeEventListener('touchend', handleTouchEnd);
    };
  }, [viewMode, zoom, areaDrawMode, currentPage, numPages]);

  // Load PDF document (disableRange avoids proxy HTTP 206 stalls so all pages of large 20-25 MB PDFs load reliably)
  useEffect(() => {
    let active = true;
    setPdfLoading(true);
    setPdfLoadProgress(null);
    setPdfError('');
    extractedPageSetRef.current = new Set();

    const origin = window.location.origin;
    const token = getAuthToken();
    const loadingTask = getDocument({
      url: `/api/documents/${doc.id}/file`,
      httpHeaders: token ? { Authorization: `Bearer ${token}` } : undefined,
      wasmUrl: `${origin}/pdfjs/wasm/`,
      cMapUrl: `${origin}/pdfjs/cmaps/`,
      cMapPacked: true,
      standardFontDataUrl: `${origin}/pdfjs/standard_fonts/`,
      iccUrl: `${origin}/pdfjs/iccs/`,
      disableRange: true,
      disableStream: false,
      disableAutoFetch: false,
    });

    loadingTask.onProgress = ({ loaded, total }: { loaded: number; total: number }) => {
      if (!active || !total || total <= 0) return;
      setPdfLoadProgress(Math.min(100, Math.round((loaded / total) * 100)));
    };

    const pendingBatch: ExtractedPageText[] = [];
    const flushPendingBatch = () => {
      if (!active || pendingBatch.length === 0) return;
      const chunk = pendingBatch.splice(0, pendingBatch.length);
      setExtractedPages((prev) => {
        const map = new Map<number, ExtractedPageText>(prev.map((item) => [item.pageNumber, item]));
        for (const entry of chunk) {
          map.set(entry.pageNumber, entry);
        }
        return Array.from(map.values()).sort((a, b) => a.pageNumber - b.pageNumber);
      });
    };

    const extractPageIntoState = async (pdf: PDFDocumentProxy, pageNum: number) => {
      if (!active || extractedPageSetRef.current.has(pageNum)) return;
      extractedPageSetRef.current.add(pageNum);
      try {
        const page = await pdf.getPage(pageNum);
        const content = await page.getTextContent();
        if (!active) return;
        const grouped = groupTextItemsIntoParagraphs(
          content.items as Array<{ str: string; transform?: number[]; hasEOL?: boolean }>
        );
        const savedOcr = initialOcrMapRef.current.get(pageNum);
        const nextEntry: ExtractedPageText =
          !grouped.rawText.trim() && savedOcr && savedOcr.rawText.trim()
            ? savedOcr
            : {
                pageNumber: pageNum,
                paragraphs: grouped.paragraphs,
                rawText: grouped.rawText,
              };

        pendingBatch.push(nextEntry);
      } catch {
        const savedOcr = initialOcrMapRef.current.get(pageNum);
        if (savedOcr) {
          pendingBatch.push(savedOcr);
        }
      }
    };

    loadingTask.promise
      .then(async (pdf) => {
        if (!active) return;
        setPdfProxy(pdf);
        setNumPages(pdf.numPages);
        setPdfLoading(false);
        setPdfLoadProgress(null);
        if (pdf.numPages !== doc.page_count) {
          void onUpdateDocument(doc.id, { page_count: pdf.numPages });
        }

        try {
          const initialTargetPage = Math.max(1, Math.min(pdf.numPages, doc.last_page || 1));
          const samplePage = await pdf.getPage(initialTargetPage);
          if (active) {
            const vp = samplePage.getViewport({ scale: 1 });
            setDefaultPageSize({ width: vp.width, height: vp.height });
          }
        } catch {
          // keep default size
        }

        try {
          const rawOutline = await pdf.getOutline();
          if (rawOutline && active) {
            const resolveOutline = async (items: typeof rawOutline): Promise<OutlineNode[]> => {
              const out: OutlineNode[] = [];
              for (const item of items) {
                let pageNumber: number | null = null;
                if (item.dest) {
                  try {
                    const dest =
                      typeof item.dest === 'string'
                        ? await pdf.getDestination(item.dest)
                        : item.dest;
                    if (Array.isArray(dest) && dest[0]) {
                      const idx = await pdf.getPageIndex(dest[0]);
                      pageNumber = idx + 1;
                    }
                  } catch {
                    pageNumber = null;
                  }
                }
                const children = item.items?.length ? await resolveOutline(item.items) : [];
                out.push({ title: item.title, pageNumber, items: children });
              }
              return out;
            };
            const resolved = await resolveOutline(rawOutline);
            if (active) setOutline(resolved);
          }
        } catch {
          // optional
        }

        // Wait briefly so visible pages render first, then extract text gently in batches without choking the worker or React
        await new Promise((r) => setTimeout(r, 400));
        for (let p = 1; p <= pdf.numPages; p++) {
          if (!active) return;
          await extractPageIntoState(pdf, p);
          if (pendingBatch.length >= 12) {
            flushPendingBatch();
          }
          if (p % 2 === 0) {
            await new Promise((r) => setTimeout(r, 35));
          }
        }
        flushPendingBatch();
      })
      .catch((err) => {
        if (!active) return;
        setPdfError(err instanceof Error ? err.message : 'Unable to load PDF.');
        setPdfLoading(false);
        setPdfLoadProgress(null);
      });

    return () => {
      active = false;
      void loadingTask.destroy();
    };
  }, [doc.id]);

  // Debounced persistence + immediate flush on Back / pagehide so reading progress never lags
  const latestProgressRef = useRef({
    last_page: currentPage,
    zoom_level: zoom,
    reader_font_size: fontSize,
    view_mode: viewMode,
  });
  useEffect(() => {
    latestProgressRef.current = {
      last_page: currentPage,
      zoom_level: zoom,
      reader_font_size: fontSize,
      view_mode: viewMode,
    };
  }, [currentPage, zoom, fontSize, viewMode]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void onUpdateDocument(doc.id, {
        last_page: currentPage,
        zoom_level: zoom,
        reader_font_size: fontSize,
        view_mode: viewMode,
      });
    }, 400);
    return () => clearTimeout(timer);
  }, [doc.id, currentPage, zoom, fontSize, viewMode, onUpdateDocument]);

  useEffect(() => {
    const handlePageHide = () => {
      void authFetch(`/api/documents/${doc.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(latestProgressRef.current),
        keepalive: true,
      }).catch(() => {});
    };
    window.addEventListener('pagehide', handlePageHide);
    return () => window.removeEventListener('pagehide', handlePageHide);
  }, [doc.id]);

  const handleBackWithFlush = useCallback(async () => {
    await onUpdateDocument(doc.id, latestProgressRef.current).catch(() => {});
    onBack();
  }, [doc.id, onBack, onUpdateDocument]);

  const scrollToTopOfPage = useCallback((page: number) => {
    const container = viewportContainerRef.current;
    if (!container) return;
    programmaticScrollUntilRef.current = Date.now() + 260;

    if (page <= 1) {
      container.scrollTop = 0;
      return;
    }

    const pageEl = container.querySelector<HTMLElement>(`[data-reader-page="${page}"]`);
    if (pageEl) {
      const containerRect = container.getBoundingClientRect();
      const pageRect = pageEl.getBoundingClientRect();
      const targetTop = Math.max(0, container.scrollTop + (pageRect.top - containerRect.top) - 16);
      container.scrollTop = targetTop;
    } else {
      container.scrollTop = 0;
    }
  }, []);

  const goToPage = useCallback(
    (page: number) => {
      const clamped = Math.max(1, Math.min(numPages, Math.round(page)));
      setCurrentPage(clamped);
      setPageInput(String(clamped));
      setActiveHighlightBar(null);
      requestAnimationFrame(() => scrollToTopOfPage(clamped));
    },
    [numPages, scrollToTopOfPage]
  );

  // Align viewport to top of saved page on initial open & when toggling PDF/Text mode
  useEffect(() => {
    if (pdfLoading) return;
    if (!initialScrollDoneRef.current) {
      initialScrollDoneRef.current = true;
      if (currentPage > 1) {
        requestAnimationFrame(() => scrollToTopOfPage(currentPage));
      }
      prevViewModeRef.current = viewMode;
      return;
    }
    if (prevViewModeRef.current !== viewMode) {
      prevViewModeRef.current = viewMode;
      requestAnimationFrame(() => scrollToTopOfPage(currentPage));
    }
  }, [pdfLoading, viewMode, currentPage, scrollToTopOfPage]);

  // Preserve reading vertical position proportionally when zooming in PDF mode
  useEffect(() => {
    const prevZoom = prevZoomRef.current;
    if (prevZoom === zoom) return;
    prevZoomRef.current = zoom;
    if (viewMode !== 'pdf' || !viewportContainerRef.current) return;
    const container = viewportContainerRef.current;
    const ratio = zoom / prevZoom;
    programmaticScrollUntilRef.current = Date.now() + 180;
    requestAnimationFrame(() => {
      container.scrollTop = Math.max(0, container.scrollTop * ratio);
    });
  }, [zoom, viewMode]);

  // Update active page automatically as user scrolls with hand / wheel
  const handleViewportScroll = useCallback(() => {
    if (Date.now() < programmaticScrollUntilRef.current) return;
    if (scrollRafRef.current !== null) return;

    scrollRafRef.current = requestAnimationFrame(() => {
      scrollRafRef.current = null;
      const container = viewportContainerRef.current;
      if (!container) return;

      const pageEls = container.querySelectorAll<HTMLElement>('[data-reader-page]');
      if (pageEls.length === 0) return;

      const containerRect = container.getBoundingClientRect();
      const focusY = containerRect.top + Math.min(140, containerRect.height * 0.28);
      const nearBottom =
        container.scrollTop + container.clientHeight >= container.scrollHeight - 24;

      let detectedPage = 1;
      if (nearBottom) {
        const lastEl = pageEls[pageEls.length - 1];
        const pg = Number(lastEl.getAttribute('data-reader-page'));
        if (Number.isFinite(pg) && pg >= 1) detectedPage = pg;
      } else {
        for (const el of pageEls) {
          const rect = el.getBoundingClientRect();
          const pg = Number(el.getAttribute('data-reader-page'));
          if (!Number.isFinite(pg)) continue;
          if (rect.top <= focusY) {
            detectedPage = pg;
          }
          if (rect.bottom >= focusY) {
            detectedPage = pg;
            break;
          }
        }
      }

      setCurrentPage((prev) => {
        if (prev !== detectedPage) {
          setPageInput(String(detectedPage));
          return detectedPage;
        }
        return prev;
      });
    });
  }, []);

  useEffect(() => {
    return () => {
      if (scrollRafRef.current !== null) {
        cancelAnimationFrame(scrollRafRef.current);
      }
    };
  }, []);

  // Search
  useEffect(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) {
      setSearchMatches([]);
      setActiveMatchIdx(0);
      return;
    }
    const matchingPages = extractedPages
      .filter((p) => p.rawText.toLowerCase().includes(q))
      .map((p) => p.pageNumber);
    setSearchMatches(matchingPages);
    setActiveMatchIdx(0);
    if (matchingPages.length > 0 && !matchingPages.includes(currentPage)) {
      goToPage(matchingPages[0]);
    }
  }, [searchTerm, extractedPages]);

  const copyToClipboard = useCallback(async (text: string): Promise<boolean> => {
    const clean = text.trim();
    if (!clean) return false;
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(clean);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) {
      try {
        const ta = window.document.createElement('textarea');
        ta.value = clean;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        window.document.body.appendChild(ta);
        ta.select();
        ok = window.document.execCommand('copy');
        window.document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }
    if (ok) {
      setCopiedNotice(true);
      if (copyNoticeTimerRef.current) window.clearTimeout(copyNoticeTimerRef.current);
      copyNoticeTimerRef.current = window.setTimeout(() => {
        setCopiedNotice(false);
        copyNoticeTimerRef.current = null;
      }, 2000);
    }
    return ok;
  }, []);

  // Keyboard shortcuts (including Ctrl+C / Cmd+C fallback for highlighted selection)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
        const nativeSel = window.getSelection()?.toString().trim();
        if (!nativeSel && activeHighlightBar) {
          const hl = highlights.find((h) => h.id === activeHighlightBar.highlightId);
          if (hl?.selected_text) {
            e.preventDefault();
            void copyToClipboard(hl.selected_text);
          }
        }
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToPage(currentPage + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToPage(currentPage - 1);
      } else if (e.key === '=' || e.key === '+') {
        e.preventDefault();
        if (viewMode === 'pdf') {
          setZoom((z) => Math.min(2.5, Number((z + 0.15).toFixed(2))));
        } else {
          setFontSize((f) => Math.min(30, f + 1));
        }
      } else if (e.key === '-') {
        e.preventDefault();
        if (viewMode === 'pdf') {
          setZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))));
        } else {
          setFontSize((f) => Math.max(13, f - 1));
        }
      } else if (e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setEditingBookmark(null);
        setBookmarkModalOpen(true);
      } else if (e.key === 'Escape') {
        setActiveHighlightBar(null);
        setCopyMenuOpen(false);
        setImageTextSheetPage(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeHighlightBar, copyToClipboard, currentPage, goToPage, highlights, viewMode]);

  // Optimistic highlight/text-color saver
  const saveHighlight = useCallback(
    async (
      pageNumber: number,
      selectedText: string,
      rects: HighlightRect[],
      clientX: number,
      clientY: number,
      colorOverride?: string,
      styleOverride?: HighlightStyleType
    ) => {
      const cleanText = selectedText.trim();
      if (!cleanText) return;
      const colorToUse = colorOverride ?? activeHighlightColor;
      const styleToUse = styleOverride ?? activeStyleType;
      const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      const optimisticRecord: HighlightRecord = {
        id: tempId,
        document_id: doc.id,
        page_number: pageNumber,
        selected_text: cleanText.slice(0, 2000),
        color: colorToUse,
        style_type: styleToUse,
        rects_json: JSON.stringify(rects),
        created_at: new Date().toISOString(),
      };

      setHighlights((prev) => [...prev, optimisticRecord]);
      const clampedX = Math.max(150, Math.min(window.innerWidth - 150, clientX));
      const clampedY = Math.max(84, Math.min(window.innerHeight - 70, clientY));
      setActiveHighlightBar({
        highlightId: tempId,
        x: clampedX,
        y: clampedY,
      });

      try {
        const res = await authFetch(`/api/documents/${doc.id}/highlights`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            page_number: pageNumber,
            selected_text: cleanText.slice(0, 2000),
            color: colorToUse,
            style_type: styleToUse,
            rects,
          }),
        });
        const parsed = await parseSafeJson<{ highlight?: HighlightRecord }>(res);
        if (!res.ok || !parsed.data?.highlight) return;
        const savedHighlight = parsed.data.highlight;
        setHighlights((prev) => prev.map((h) => (h.id === tempId ? savedHighlight : h)));
        setActiveHighlightBar((prev) =>
          prev && prev.highlightId === tempId ? { ...prev, highlightId: savedHighlight.id } : prev
        );
      } catch {
        // keep local highlight if offline
      }
    },
    [doc.id, activeHighlightColor, activeStyleType]
  );

  // Extract current browser selection snapshot across any visible page without clearing mobile selection handles
  const readCurrentSelection = useCallback((): {
    pageNumber: number;
    text: string;
    rects: HighlightRect[];
    x: number;
    y: number;
  } | null => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) return null;
    const text = sel.toString().trim();
    if (!text) return null;
    const range = sel.getRangeAt(0);

    const startEl =
      range.startContainer.nodeType === Node.ELEMENT_NODE
        ? (range.startContainer as HTMLElement)
        : range.startContainer.parentElement;
    const pageContainer = startEl?.closest<HTMLElement>('[data-reader-page]');
    if (!pageContainer) return null;

    const pageNum = Number(pageContainer.getAttribute('data-reader-page'));
    if (!Number.isFinite(pageNum) || pageNum < 1) return null;

    if (viewMode === 'pdf') {
      const textLayerEl = pageContainer.querySelector<HTMLElement>('.textLayer');
      if (!textLayerEl) return null;
      const touchesTextLayer =
        textLayerEl.contains(range.startContainer) ||
        textLayerEl.contains(range.endContainer) ||
        range.intersectsNode(textLayerEl);
      if (!touchesTextLayer) return null;

      const wrapperRect = pageContainer.getBoundingClientRect();
      if (wrapperRect.width <= 0 || wrapperRect.height <= 0) return null;

      const rawRects = Array.from(range.getClientRects());
      const normalized: HighlightRect[] = [];
      for (const r of rawRects) {
        if (r.width < 2 || r.height < 2) continue;
        const left = Math.max(wrapperRect.left, Math.min(wrapperRect.right, r.left));
        const right = Math.max(wrapperRect.left, Math.min(wrapperRect.right, r.right));
        const top = Math.max(wrapperRect.top, Math.min(wrapperRect.bottom, r.top));
        const bottom = Math.max(wrapperRect.top, Math.min(wrapperRect.bottom, r.bottom));
        if (right - left < 2 || bottom - top < 2) continue;
        normalized.push({
          x: (left - wrapperRect.left) / wrapperRect.width,
          y: (top - wrapperRect.top) / wrapperRect.height,
          w: (right - left) / wrapperRect.width,
          h: (bottom - top) / wrapperRect.height,
        });
      }
      const merged = mergeLineRects(normalized);
      if (merged.length === 0) return null;
      const anchor = rawRects[0];
      return {
        pageNumber: pageNum,
        text,
        rects: merged,
        x: anchor.left + anchor.width / 2,
        y: anchor.top - 14,
      };
    }

    if (viewMode === 'text') {
      const rect = range.getBoundingClientRect();
      return {
        pageNumber: pageNum,
        text,
        rects: [],
        x: rect.left + rect.width / 2,
        y: rect.top - 14,
      };
    }

    return null;
  }, [viewMode]);

  // Highlight in Reflow Text Mode on desktop mouseup selection or mobile double-tap
  const handleTextModeHighlight = useCallback(
    async (pageNumber: number, e: React.MouseEvent<HTMLElement> | React.TouchEvent<HTMLElement>) => {
      if ('changedTouches' in e) {
        const sel = window.getSelection();
        if (sel && !sel.isCollapsed && sel.toString().trim()) {
          const snap = readCurrentSelection();
          if (snap) setPendingSelection(snap);
          lastTapRef.current = null;
          return;
        }
        const touch = e.changedTouches[0];
        if (!touch) return;
        const now = Date.now();
        const prevTap = lastTapRef.current;
        if (
          prevTap &&
          now - prevTap.time < 340 &&
          Math.hypot(touch.clientX - prevTap.x, touch.clientY - prevTap.y) < 36
        ) {
          lastTapRef.current = null;
          const p = (e.target as HTMLElement).closest('p');
          if (p?.textContent?.trim()) {
            await saveHighlight(pageNumber, p.textContent.trim(), [], touch.clientX, touch.clientY - 18);
          }
        } else {
          lastTapRef.current = { time: now, x: touch.clientX, y: touch.clientY };
        }
        return;
      }

      const sel = window.getSelection();
      if (sel && !sel.isCollapsed && sel.toString().trim()) {
        const range = sel.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        const text = sel.toString().trim();
        sel.removeAllRanges();
        await saveHighlight(pageNumber, text, [], rect.left + rect.width / 2, rect.top - 14);
      }
    },
    [readCurrentSelection, saveHighlight]
  );

  const handleUpdateHighlight = async (
    highlightId: string,
    updates: { color?: string; style_type?: HighlightStyleType }
  ) => {
    if (updates.color) setActiveHighlightColor(updates.color);
    if (updates.style_type) setActiveStyleType(updates.style_type);

    setHighlights((prev) =>
      prev.map((h) => (h.id === highlightId ? { ...h, ...updates } : h))
    );
    if (highlightId.startsWith('temp-')) return;

    await authFetch(`/api/highlights/${highlightId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
  };

  const handleDeleteHighlight = async (highlightId: string) => {
    setActiveHighlightBar((prev) => (prev?.highlightId === highlightId ? null : prev));
    setHighlights((prev) => prev.filter((h) => h.id !== highlightId));
    if (highlightId.startsWith('temp-')) return;
    await authFetch(`/api/highlights/${highlightId}`, { method: 'DELETE' });
  };

  const handleAddCustomColor = (hex: string) => {
    if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return;
    setHighlightColors((prev) => (prev.includes(hex) ? prev : [...prev, hex]));
    setActiveHighlightColor(hex);
    if (activeHighlightBar) {
      void handleUpdateHighlight(activeHighlightBar.highlightId, { color: hex });
    }
  };

  // Save selected line(s) directly as a Bookmark in 1 tap (works on mobile & desktop)
  const handleBookmarkSelectedText = useCallback(
    async (text: string, pageNum: number = currentPage) => {
      const clean = text.trim();
      if (!clean) return;
      const label = clean.slice(0, 90);
      const note = clean.length > 90 ? clean.slice(0, 480) : '';
      const alreadyExists = bookmarks.some(
        (b) => b.page_number === pageNum && b.label === label
      );
      if (alreadyExists) return;

      const res = await authFetch(`/api/documents/${doc.id}/bookmarks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          page_number: pageNum,
          label,
          note,
          color: 'amber',
        }),
      });
      const parsed = await parseSafeJson<{ bookmark?: BookmarkRecord }>(res);
      if (!res.ok || !parsed.data?.bookmark) return;
      const savedBookmark = parsed.data.bookmark;
      setBookmarks((prev) =>
        [...prev, savedBookmark].sort((a, b) => a.page_number - b.page_number)
      );
    },
    [bookmarks, currentPage, doc.id]
  );

  // Keep mobile selection handles intact while showing live Save/Bookmark/Color bar
  useEffect(() => {
    const onSelectionChange = () => {
      const next = readCurrentSelection();
      setPendingSelection(next);
    };
    document.addEventListener('selectionchange', onSelectionChange);
    return () => document.removeEventListener('selectionchange', onSelectionChange);
  }, [readCurrentSelection]);

  const handleFitWidth = async () => {
    if (!pdfProxy || !viewportContainerRef.current) return;
    const page = await pdfProxy.getPage(currentPage);
    const unscaled = page.getViewport({ scale: 1 });
    const containerWidth = viewportContainerRef.current.clientWidth - 48;
    if (containerWidth > 120) {
      const nextScale = Math.max(
        0.5,
        Math.min(2.2, Number((containerWidth / unscaled.width).toFixed(2)))
      );
      setZoom(nextScale);
    }
  };

  const fullDocumentText = useMemo(() => {
    return [...extractedPages]
      .sort((a, b) => a.pageNumber - b.pageNumber)
      .filter((p) => p.rawText.trim().length > 0)
      .map((p) => `[Page ${p.pageNumber}]\n${p.rawText}`)
      .join('\n\n');
  }, [extractedPages]);

  const currentPageBookmarks = bookmarks.filter((b) => b.page_number === currentPage);
  const bookmarkedPageSet = useMemo(() => new Set(bookmarks.map((b) => b.page_number)), [bookmarks]);

  // Custom refined highlighter marker pen cursor (replaces harsh crosshair '+' cursor)
  const highlighterCursor = useMemo(() => {
    const safeColor = encodeURIComponent(activeHighlightColor);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path d="M15.5 3.5l5 5-11 11H4.5v-5l11-11z" fill="${safeColor}" stroke="%231E1B18" stroke-width="1.5" stroke-linejoin="round"/><path d="M13 6l5 5" stroke="%231E1B18" stroke-width="1.5"/><path d="M4.5 19.5l3-0.5-2.5-2.5-0.5 3z" fill="%231E1B18"/></svg>`;
    return `url("data:image/svg+xml,${svg}") 3 21, text`;
  }, [activeHighlightColor]);

  // Auto-highlight text selection even if the user releases the mouse slightly outside the page/article margin
  useEffect(() => {
    if (viewMode === 'pdf' && areaDrawMode) return;
    const onGlobalMouseUp = (e: MouseEvent) => {
      if (e.detail >= 2) return;
      const snap = readCurrentSelection();
      if (!snap) return;
      window.getSelection()?.removeAllRanges();
      setPendingSelection(null);
      void saveHighlight(snap.pageNumber, snap.text, snap.rects, snap.x, snap.y);
    };
    window.addEventListener('mouseup', onGlobalMouseUp);
    return () => window.removeEventListener('mouseup', onGlobalMouseUp);
  }, [viewMode, areaDrawMode, readCurrentSelection, saveHighlight]);

  const handlePageSizeMeasured = useCallback(
    (pageNumber: number, size: { width: number; height: number }) => {
      pageSizesRef.current[pageNumber] = size;
    },
    []
  );

  const handleOpenHighlightBarFromPage = useCallback(
    (highlightId: string, clientX: number, clientY: number) => {
      setActiveHighlightBar({
        highlightId,
        x: Math.max(150, Math.min(window.innerWidth - 150, clientX)),
        y: Math.max(84, clientY - 14),
      });
    },
    []
  );

  const handleSelectionSnapshot = useCallback(() => {
    const snap = readCurrentSelection();
    if (snap) setPendingSelection(snap);
  }, [readCurrentSelection]);

  const handleExtractPageWithAi = useCallback(
    async (targetPage: number = currentPage): Promise<ExtractedPageText | null> => {
      if (!pdfProxy || ocrLoadingPage !== null) return null;
      setOcrLoadingPage(targetPage);
      try {
        const page = await pdfProxy.getPage(targetPage);
        const viewport = page.getViewport({ scale: 1.5 });
        const offscreen = window.document.createElement('canvas');
        offscreen.width = Math.floor(viewport.width);
        offscreen.height = Math.floor(viewport.height);
        const ctx = offscreen.getContext('2d');
        if (!ctx) return null;
        await page.render({ canvas: offscreen, canvasContext: ctx, viewport }).promise;
        const imageDataUrl = offscreen.toDataURL('image/jpeg', 0.85);

        const res = await authFetch('/api/ai/ocr-page', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ documentId: doc.id, pageNumber: targetPage, imageDataUrl }),
        });
        const parsed = await parseSafeJson<{ paragraphs?: string[]; rawText?: string }>(res);
        if (!res.ok || !parsed.data) return null;
        const result: ExtractedPageText = {
          pageNumber: targetPage,
          paragraphs: parsed.data.paragraphs ?? [],
          rawText: parsed.data.rawText ?? '',
        };
        setExtractedPages((prev) => {
          const rest = prev.filter((p) => p.pageNumber !== targetPage);
          return [...rest, result].sort((a, b) => a.pageNumber - b.pageNumber);
        });
        return result;
      } finally {
        setOcrLoadingPage(null);
      }
    },
    [currentPage, doc.id, ocrLoadingPage, pdfProxy]
  );

  const handleCopyCurrentPage = async () => {
    setCopyMenuOpen(false);
    const pageData = extractedPages.find((p) => p.pageNumber === currentPage);
    if (pageData && pageData.rawText.trim()) {
      await copyToClipboard(pageData.rawText);
      return;
    }
    setImageTextSheetPage(currentPage);
    const extracted = await handleExtractPageWithAi(currentPage);
    if (extracted?.rawText.trim()) {
      await copyToClipboard(extracted.rawText);
    }
  };

  const handleCopyFullPdf = async () => {
    setCopyMenuOpen(false);
    if (fullDocumentText.trim()) {
      await copyToClipboard(fullDocumentText);
      return;
    }
    setImageTextSheetPage(currentPage);
    const extracted = await handleExtractPageWithAi(currentPage);
    if (extracted?.rawText.trim()) {
      await copyToClipboard(extracted.rawText);
    }
  };

  const handleSaveBookmark = async (payload: {
    label: string;
    note: string;
    color: BookmarkColor;
  }) => {
    if (editingBookmark) {
      const data = await apiFetchJson<{ bookmark?: BookmarkRecord; error?: string }>(
        `/api/bookmarks/${editingBookmark.id}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );
      if (!data.bookmark) throw new Error('Failed to update bookmark');
      setBookmarks((prev) => prev.map((b) => (b.id === data.bookmark!.id ? data.bookmark! : b)));
    } else {
      const data = await apiFetchJson<{ bookmark?: BookmarkRecord; error?: string }>(
        `/api/documents/${doc.id}/bookmarks`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            page_number: currentPage,
            ...payload,
          }),
        }
      );
      if (!data.bookmark) throw new Error('Failed to save bookmark');
      setBookmarks((prev) =>
        [...prev, data.bookmark!].sort((a, b) => a.page_number - b.page_number)
      );
    }
  };

  const handleQuickSaveSuggestedBookmark = async (page: number, title: string, reason: string) => {
    const validPage = Math.max(1, Math.min(numPages, page));
    const res = await authFetch(`/api/documents/${doc.id}/bookmarks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        page_number: validPage,
        label: title,
        note: reason,
        color: 'emerald',
      }),
    });
    const parsed = await parseSafeJson<{ bookmark?: BookmarkRecord }>(res);
    if (res.ok && parsed.data?.bookmark) {
      const savedBookmark = parsed.data.bookmark;
      setBookmarks((prev) =>
        [...prev, savedBookmark].sort((a, b) => a.page_number - b.page_number)
      );
    }
  };

  const handleDeleteBookmark = async (bookmarkId: string) => {
    const res = await authFetch(`/api/bookmarks/${bookmarkId}`, { method: 'DELETE' });
    if (res.ok) {
      setBookmarks((prev) => prev.filter((b) => b.id !== bookmarkId));
    }
  };

  const handleAnalyzeWithAi = async () => {
    setAiError('');
    setAiAnalyzing(true);
    try {
      const data = await apiFetchJson<{ analysis?: AiAnalysisResult; error?: string }>(
        '/api/ai/summarize',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            documentId: doc.id,
            extractedText: fullDocumentText,
            language: lang,
          }),
        }
      );
      if (!data.analysis) {
        throw new Error(data.error || 'AI analysis failed.');
      }
      setAiAnalysis(data.analysis);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI analysis failed.');
    } finally {
      setAiAnalyzing(false);
    }
  };

  const handleAskAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || askingAi) return;
    const q = question.trim();
    setQuestion('');
    setAiError('');
    setAskingAi(true);
    try {
      const data = await apiFetchJson<{
        userMessage?: AiMessageRecord;
        assistantMessage?: AiMessageRecord;
        error?: string;
      }>('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentId: doc.id,
          question: q,
          extractedText: fullDocumentText,
          currentPage,
          language: lang,
        }),
      });
      if (!data.userMessage || !data.assistantMessage) {
        throw new Error(data.error || 'AI request failed.');
      }
      setMessages((prev) => [...prev, data.userMessage!, data.assistantMessage!]);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI chat failed.');
    } finally {
      setAskingAi(false);
    }
  };

  const handleClearChat = async () => {
    const res = await authFetch(`/api/documents/${doc.id}/ai-messages`, { method: 'DELETE' });
    if (res.ok) setMessages([]);
  };

  const renderMessageWithClickablePages = (content: string) => {
    const parts = content.split(/(\[Page\s+\d+\]|Page\s+\d+)/gi);
    return parts.map((part, idx) => {
      const match = part.match(/Page\s+(\d+)/i);
      if (match) {
        const pg = Number(match[1]);
        if (pg >= 1 && pg <= numPages) {
          return (
            <button
              key={idx}
              type="button"
              onClick={() => goToPage(pg)}
              className="mx-0.5 inline-flex items-center rounded bg-[#EEF4F0] px-1.5 py-0.5 font-mono-tabular text-[11px] font-semibold text-[#234E3E] hover:bg-[#DDEAE2] dark:bg-[#1E2E26] dark:text-[#6EE7B7] cursor-pointer"
            >
              Page {pg}
            </button>
          );
        }
      }
      return <span key={idx}>{part}</span>;
    });
  };

  const renderParagraphWithHighlightsAndSearch = (para: string, pageNumber: number) => {
    const pageHls = highlights.filter((h) => h.page_number === pageNumber);
    const spans: Array<{ start: number; end: number; hl: HighlightRecord }> = [];
    for (const hl of pageHls) {
      if (hl.selected_text.length < 2) continue;
      let searchFrom = 0;
      const idx = para.indexOf(hl.selected_text, searchFrom);
      if (idx !== -1) {
        const end = idx + hl.selected_text.length;
        const overlaps = spans.some((s) => idx < s.end && end > s.start);
        if (!overlaps) {
          spans.push({ start: idx, end, hl });
        }
        searchFrom = end;
      }
    }
    spans.sort((a, b) => a.start - b.start);

    const renderPlainWithSearch = (chunk: string, keyPrefix: string) => {
      const q = searchTerm.trim();
      if (!q) return chunk;
      const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(${escaped})`, 'gi');
      const parts = chunk.split(regex);
      return parts.map((part, i) =>
        i % 2 === 1 ? (
          <mark key={`${keyPrefix}-${i}`} className="rounded bg-amber-200 px-0.5 text-[#1E1B18]">
            {part}
          </mark>
        ) : (
          <span key={`${keyPrefix}-${i}`}>{part}</span>
        )
      );
    };

    if (spans.length === 0) {
      return renderPlainWithSearch(para, 'plain');
    }

    const nodes: React.ReactNode[] = [];
    let cursor = 0;
    spans.forEach((span, idx) => {
      if (span.start > cursor) {
        nodes.push(
          <span key={`pre-${idx}`}>
            {renderPlainWithSearch(para.slice(cursor, span.start), `pre-${idx}`)}
          </span>
        );
      }
      const segmentText = para.slice(span.start, span.end);
      const isInk = span.hl.style_type === 'text';
      nodes.push(
        isInk ? (
          <span
            key={span.hl.id}
            onClick={(e) => {
              e.stopPropagation();
              const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
              setActiveHighlightBar({
                highlightId: span.hl.id,
                x: Math.max(150, Math.min(window.innerWidth - 150, rect.left + rect.width / 2)),
                y: Math.max(84, rect.top - 14),
              });
            }}
            style={{ color: span.hl.color }}
            className="cursor-pointer font-semibold underline decoration-current/35 decoration-dotted underline-offset-4"
          >
            {segmentText}
          </span>
        ) : (
          <mark
            key={span.hl.id}
            onClick={(e) => {
              e.stopPropagation();
              const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
              setActiveHighlightBar({
                highlightId: span.hl.id,
                x: Math.max(150, Math.min(window.innerWidth - 150, rect.left + rect.width / 2)),
                y: Math.max(84, rect.top - 14),
              });
            }}
            style={{ backgroundColor: span.hl.color }}
            className="cursor-pointer rounded-xs px-0.5 text-[#1E1B18]"
          >
            {segmentText}
          </mark>
        )
      );
      cursor = span.end;
    });
    if (cursor < para.length) {
      nodes.push(
        <span key="tail">{renderPlainWithSearch(para.slice(cursor), 'tail')}</span>
      );
    }
    return nodes;
  };

  const paperStyles: Record<PaperTone, string> = {
    paper: 'bg-[#FFFFFF] text-[#1E1B18] border-[#E5DFD3]',
    sepia: 'bg-[#F8F1E3] text-[#2C2217] border-[#E2D6BE]',
    night: 'bg-[#1A1815] text-[#EFECE6] border-[#2E2A24]',
  };

  const activeHighlight = activeHighlightBar
    ? highlights.find((h) => h.id === activeHighlightBar.highlightId) ?? null
    : null;

  return (
    <div className="flex h-[calc(100dvh-3.5rem)] w-full max-w-full flex-col overflow-hidden bg-[#EFECE4] dark:bg-[#12100E]">
      {/* Hidden native color input for adding custom highlight colors */}
      <input
        ref={colorPickerRef}
        type="color"
        aria-label={t.addColor}
        defaultValue="#FDBA74"
        onChange={(e) => handleAddCustomColor(e.target.value)}
        className="sr-only"
      />

      {/* Clean Minimal Reader Toolbar (Fixed 1x scale, never zooms with PDF) */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#E5DFD3] bg-[#FCFBF8] px-3 py-2 sm:px-4 dark:border-[#2E2A24] dark:bg-[#1C1A17]">
        {/* Left */}
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => void handleBackWithFlush()}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E5DFD3] px-2.5 text-xs font-medium text-[#1E1B18] hover:bg-[#F3EFE6] dark:border-[#2E2A24] dark:text-[#EFECE6] dark:hover:bg-[#27231E] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t.backToLibrary}</span>
          </button>

          <button
            type="button"
            onClick={() => setLeftOpen((o) => !o)}
            title={t.bookmarksTab}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              leftOpen
                ? 'border-[#234E3E] bg-[#EEF4F0] text-[#234E3E] dark:border-[#3D7A62] dark:bg-[#1E2E26] dark:text-[#6EE7B7]'
                : 'border-[#E5DFD3] text-[#1E1B18] hover:bg-[#F3EFE6] dark:border-[#2E2A24] dark:text-[#EFECE6]'
            }`}
          >
            <PanelLeft className="h-3.5 w-3.5" />
            <span>{t.savedListBtn}</span>
            <span className="font-mono-tabular text-[11px] opacity-75">
              ({bookmarks.length + highlights.length})
            </span>
          </button>

          {editingTitle ? (
            <input
              type="text"
              autoFocus
              value={titleDraft}
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={() => void commitTitleRename()}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void commitTitleRename();
                } else if (e.key === 'Escape') {
                  setTitleDraft(doc.title);
                  setEditingTitle(false);
                }
              }}
              className="font-reader-serif h-8 w-40 rounded-md border border-[#234E3E] bg-white px-2 text-sm font-semibold text-[#1E1B18] focus:outline-none sm:w-60 dark:bg-[#151310] dark:text-[#EFECE6]"
            />
          ) : (
            <h1
              onDoubleClick={() => {
                setTitleDraft(doc.title);
                setEditingTitle(true);
              }}
              title={t.doubleClickToRename}
              className="font-reader-serif max-w-[130px] cursor-text truncate rounded px-1 py-0.5 text-sm font-semibold text-[#1E1B18] hover:bg-[#EFECE4] sm:max-w-[240px] dark:text-[#EFECE6] dark:hover:bg-[#26221D]"
            >
              {doc.title}
            </h1>
          )}

          <button
            type="button"
            onClick={() => void onUpdateDocument(doc.id, { is_starred: doc.is_starred ? 0 : 1 })}
            title={doc.is_starred ? t.bookmarkedPdf : t.bookmarkPdf}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors shrink-0 cursor-pointer ${
              doc.is_starred
                ? 'text-[#B45309] dark:text-amber-400'
                : 'text-[#8A8277] hover:bg-[#F3EFE6] hover:text-[#1E1B18] dark:hover:bg-[#27231E]'
            }`}
          >
            <Star className="h-3.5 w-3.5" fill={doc.is_starred ? 'currentColor' : 'none'} />
          </button>
        </div>

        {/* Center: Mode, Zoom/Text Size, Highlighter Palette, Page Stepper */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <div className="flex items-center rounded-lg bg-[#EBE6DC] p-0.5 dark:bg-[#26221D]">
            <button
              type="button"
              onClick={() => setViewMode('pdf')}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'pdf'
                  ? 'bg-[#FCFBF8] text-[#1E1B18] shadow-xs dark:bg-[#342F28] dark:text-[#EFECE6]'
                  : 'text-[#6E675F] hover:text-[#1E1B18] dark:text-[#A8A095]'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              <span>{t.pdfView}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('text')}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'text'
                  ? 'bg-[#FCFBF8] text-[#1E1B18] shadow-xs dark:bg-[#342F28] dark:text-[#EFECE6]'
                  : 'text-[#6E675F] hover:text-[#1E1B18] dark:text-[#A8A095]'
              }`}
            >
              <TypeIcon className="h-3.5 w-3.5" />
              <span>{t.textMode}</span>
            </button>
          </div>

          {viewMode === 'pdf' ? (
            <div className="flex items-center gap-0.5 rounded-lg border border-[#E5DFD3] bg-[#FCFBF8] px-1 py-0.5 dark:border-[#2E2A24] dark:bg-[#151310]">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
                aria-label="Zoom out"
                className="flex h-7 w-7 items-center justify-center rounded text-[#6E675F] hover:bg-[#EFECE4] dark:text-[#A8A095] dark:hover:bg-[#26221D] cursor-pointer"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <select
                aria-label="Zoom level"
                value={ZOOM_PRESETS.includes(zoom) ? String(zoom) : 'custom'}
                onChange={(e) => {
                  if (e.target.value === 'fit') {
                    void handleFitWidth();
                  } else if (e.target.value !== 'custom') {
                    setZoom(Number(e.target.value));
                  }
                }}
                className="bg-transparent px-1 font-mono-tabular text-xs font-medium text-[#1E1B18] focus:outline-none dark:text-[#EFECE6] cursor-pointer"
              >
                {!ZOOM_PRESETS.includes(zoom) && (
                  <option value="custom">{Math.round(zoom * 100)}%</option>
                )}
                {ZOOM_PRESETS.map((z) => (
                  <option key={z} value={String(z)}>
                    {Math.round(z * 100)}%
                  </option>
                ))}
                <option value="fit">{t.fitWidth}</option>
              </select>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.15).toFixed(2))))}
                aria-label="Zoom in"
                className="flex h-7 w-7 items-center justify-center rounded text-[#6E675F] hover:bg-[#EFECE4] dark:text-[#A8A095] dark:hover:bg-[#26221D] cursor-pointer"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <div className="flex items-center gap-0.5 rounded-lg border border-[#E5DFD3] bg-[#FCFBF8] px-1 py-0.5 dark:border-[#2E2A24] dark:bg-[#151310]">
                <button
                  type="button"
                  onClick={() => setFontSize((f) => Math.max(13, f - 1))}
                  aria-label="Smaller text"
                  className="flex h-7 w-7 items-center justify-center rounded text-[#6E675F] hover:bg-[#EFECE4] dark:text-[#A8A095] cursor-pointer"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-[38px] text-center font-mono-tabular text-xs font-medium text-[#1E1B18] dark:text-[#EFECE6]">
                  {fontSize}px
                </span>
                <button
                  type="button"
                  onClick={() => setFontSize((f) => Math.min(30, f + 1))}
                  aria-label="Larger text"
                  className="flex h-7 w-7 items-center justify-center rounded text-[#6E675F] hover:bg-[#EFECE4] dark:text-[#A8A095] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-0.5 rounded-lg border border-[#E5DFD3] bg-[#FCFBF8] p-0.5 dark:border-[#2E2A24] dark:bg-[#151310]">
                {(['paper', 'sepia', 'night'] as PaperTone[]).map((tone) => (
                  <button
                    key={tone}
                    type="button"
                    onClick={() => setPaperTone(tone)}
                    className={`rounded px-2 py-1 text-[11px] font-medium capitalize transition-colors cursor-pointer ${
                      paperTone === tone
                        ? 'bg-[#234E3E] text-[#FCFBF8]'
                        : 'text-[#6E675F] hover:bg-[#EFECE4] dark:text-[#A8A095]'
                    }`}
                  >
                    {tone}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Color Tool: Highlight vs Text Color + Area Draw + Custom Swatches */}
          <div className="flex items-center gap-1 rounded-lg border border-[#E5DFD3] bg-[#FCFBF8] px-1.5 py-1 dark:border-[#2E2A24] dark:bg-[#151310]">
            <button
              type="button"
              onClick={() => setActiveStyleType('highlight')}
              title={t.highlightStyle}
              className={`inline-flex h-6 items-center gap-1 rounded px-1.5 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                activeStyleType === 'highlight'
                  ? 'bg-[#EBE6DC] text-[#1E1B18] dark:bg-[#2E2A24] dark:text-[#EFECE6]'
                  : 'text-[#6E675F] hover:text-[#1E1B18] dark:text-[#A8A095]'
              }`}
            >
              <Highlighter className="h-3 w-3" />
              <span className="hidden xl:inline">{t.highlightStyle}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveStyleType('text')}
              title={t.textColorStyle}
              className={`inline-flex h-6 items-center gap-1 rounded px-1.5 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                activeStyleType === 'text'
                  ? 'bg-[#EBE6DC] text-[#1E1B18] dark:bg-[#2E2A24] dark:text-[#EFECE6]'
                  : 'text-[#6E675F] hover:text-[#1E1B18] dark:text-[#A8A095]'
              }`}
            >
              <Baseline className="h-3 w-3" />
              <span className="hidden xl:inline">{t.textColorStyle}</span>
            </button>
            {viewMode === 'pdf' && (
              <button
                type="button"
                onClick={() => setAreaDrawMode((m) => !m)}
                title={t.areaColorTool}
                className={`inline-flex h-6 items-center gap-1 rounded px-1.5 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  areaDrawMode
                    ? 'bg-[#234E3E] text-[#FCFBF8]'
                    : 'text-[#6E675F] hover:text-[#1E1B18] dark:text-[#A8A095]'
                }`}
              >
                <SquareDashed className="h-3 w-3" />
                <span className="hidden xl:inline">{t.areaColorTool}</span>
              </button>
            )}

            <span className="mx-0.5 h-3.5 w-px bg-[#E5DFD3] dark:bg-[#2E2A24]" />

            {highlightColors.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => setActiveHighlightColor(hex)}
                aria-label={`Color ${hex}`}
                style={{ backgroundColor: hex }}
                className={`h-4 w-4 rounded-full border transition-transform cursor-pointer ${
                  activeHighlightColor === hex
                    ? 'scale-115 border-[#1E1B18] ring-1 ring-[#1E1B18] dark:border-white dark:ring-white'
                    : 'border-black/20 hover:scale-110'
                }`}
              />
            ))}
            <button
              type="button"
              onClick={() => colorPickerRef.current?.click()}
              title={t.addColor}
              aria-label={t.addColor}
              className="flex h-4 w-4 items-center justify-center rounded-full border border-dashed border-[#8A8277] text-[#6E675F] hover:border-[#1E1B18] hover:text-[#1E1B18] dark:text-[#A8A095] cursor-pointer"
            >
              <Plus className="h-2.5 w-2.5" />
            </button>
          </div>

          {/* Page Stepper */}
          <div className="flex items-center gap-0.5 rounded-lg border border-[#E5DFD3] bg-[#FCFBF8] px-1 py-0.5 dark:border-[#2E2A24] dark:bg-[#151310]">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => goToPage(currentPage - 1)}
              aria-label="Previous page"
              className="flex h-7 w-7 items-center justify-center rounded text-[#6E675F] hover:bg-[#EFECE4] disabled:opacity-35 dark:text-[#A8A095] cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const parsed = Number(pageInput);
                if (Number.isFinite(parsed)) goToPage(parsed);
              }}
              className="flex items-center gap-1 px-1 font-mono-tabular text-xs"
            >
              <input
                type="text"
                inputMode="numeric"
                value={pageInput}
                onChange={(e) => setPageInput(e.target.value)}
                onBlur={() => {
                  const parsed = Number(pageInput);
                  if (Number.isFinite(parsed) && parsed >= 1) goToPage(parsed);
                  else setPageInput(String(currentPage));
                }}
                className="w-8 rounded border border-[#E5DFD3] bg-[#F6F3EC] py-0.5 text-center font-mono-tabular text-xs text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#1C1A17] dark:text-[#EFECE6]"
              />
              <span className="text-[#8A8277]">/ {numPages}</span>
            </form>
            <button
              type="button"
              disabled={currentPage >= numPages}
              onClick={() => goToPage(currentPage + 1)}
              aria-label="Next page"
              className="flex h-7 w-7 items-center justify-center rounded text-[#6E675F] hover:bg-[#EFECE4] disabled:opacity-35 dark:text-[#A8A095] cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Right: Find, Bookmark Page, AI, Lang/Theme */}
        <div className="flex items-center gap-1.5">
          {searchOpen ? (
            <div className="flex items-center gap-1 rounded-lg border border-[#E5DFD3] bg-[#FCFBF8] px-2 py-0.5 dark:border-[#2E2A24] dark:bg-[#151310]">
              <Search className="h-3.5 w-3.5 text-[#8A8277]" />
              <input
                type="search"
                autoFocus
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t.searchInPdf}
                className="h-7 w-28 bg-transparent text-xs text-[#1E1B18] focus:outline-none dark:text-[#EFECE6]"
              />
              {searchTerm.trim() && (
                <span className="font-mono-tabular text-[11px] text-[#6E675F]">
                  {searchMatches.length > 0 ? `${activeMatchIdx + 1}/${searchMatches.length}` : t.noMatches}
                </span>
              )}
              {searchMatches.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    const next = (activeMatchIdx + 1) % searchMatches.length;
                    setActiveMatchIdx(next);
                    goToPage(searchMatches[next]);
                  }}
                  className="rounded px-1.5 py-0.5 text-[10px] font-medium hover:bg-[#EFECE4] dark:hover:bg-[#26221D] cursor-pointer"
                >
                  Next
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setSearchOpen(false);
                }}
                className="px-1 text-xs text-[#8A8277] hover:text-[#1E1B18] cursor-pointer"
              >
                ×
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              title={t.searchInPdf}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5DFD3] text-[#6E675F] hover:bg-[#F3EFE6] dark:border-[#2E2A24] dark:text-[#A8A095] cursor-pointer"
            >
              <Search className="h-3.5 w-3.5" />
            </button>
          )}

          {/* Copy Page / Copy Full PDF dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setCopyMenuOpen((o) => !o)}
              title={t.copyFullPdf}
              className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                copiedNotice
                  ? 'border-[#234E3E] bg-[#EEF4F0] text-[#234E3E] dark:border-[#3D7A62] dark:bg-[#1E2E26] dark:text-[#6EE7B7]'
                  : 'border-[#E5DFD3] bg-[#FCFBF8] text-[#1E1B18] hover:bg-[#F3EFE6] dark:border-[#2E2A24] dark:bg-[#1C1A17] dark:text-[#EFECE6]'
              }`}
            >
              {copiedNotice ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">
                {copiedNotice ? t.copiedText : t.copyText}
              </span>
              <ChevronDown className="h-3 w-3 opacity-70" />
            </button>

            {copyMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setCopyMenuOpen(false)}
                />
                <div className="absolute right-0 z-40 mt-1.5 w-48 overflow-hidden rounded-lg border border-[#E5DFD3] bg-[#FCFBF8] py-1 shadow-xl dark:border-[#2E2A24] dark:bg-[#1C1A17]">
                  <button
                    type="button"
                    onClick={() => void handleCopyCurrentPage()}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-[#1E1B18] hover:bg-[#F3EFE6] dark:text-[#EFECE6] dark:hover:bg-[#27231E] cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5 text-[#6E675F]" />
                    <span>{t.copyPage}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopyFullPdf()}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-[#1E1B18] hover:bg-[#F3EFE6] dark:text-[#EFECE6] dark:hover:bg-[#27231E] cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5 text-[#234E3E] dark:text-[#6EE7B7]" />
                    <span>{t.copyFullPdf}</span>
                  </button>
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              if (pendingSelection) {
                const snap = pendingSelection;
                window.getSelection()?.removeAllRanges();
                setPendingSelection(null);
                void saveHighlight(snap.pageNumber, snap.text, snap.rects, snap.x, snap.y);
                void handleBookmarkSelectedText(snap.text, snap.pageNumber);
                return;
              }
              setEditingBookmark(null);
              setBookmarkModalOpen(true);
            }}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentPageBookmarks.length > 0 || pendingSelection
                ? 'border-[#B45309] bg-[#B45309] text-white'
                : 'border-[#E5DFD3] bg-[#FCFBF8] text-[#1E1B18] hover:bg-[#F3EFE6] dark:border-[#2E2A24] dark:bg-[#1C1A17] dark:text-[#EFECE6]'
            }`}
          >
            {currentPageBookmarks.length > 0 ? (
              <BookmarkCheck className="h-3.5 w-3.5" />
            ) : (
              <Bookmark className="h-3.5 w-3.5" />
            )}
            <span>{t.bookmarkPage}</span>
          </button>

          <button
            type="button"
            onClick={() => setRightOpen((o) => !o)}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              rightOpen
                ? 'border-[#234E3E] bg-[#234E3E] text-[#FCFBF8]'
                : 'border-[#E5DFD3] bg-[#FCFBF8] text-[#1E1B18] hover:bg-[#F3EFE6] dark:border-[#2E2A24] dark:bg-[#1C1A17] dark:text-[#EFECE6]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{t.aiAssistant}</span>
          </button>

          <button
            type="button"
            onClick={onToggleLang}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E5DFD3] px-2 text-xs font-medium text-[#6E675F] hover:bg-[#F3EFE6] dark:border-[#2E2A24] dark:text-[#A8A095] cursor-pointer"
          >
            <Globe className="h-3.5 w-3.5" />
            <span>{lang === 'en' ? 'বাংলা' : 'EN'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label="Toggle theme"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5DFD3] text-[#6E675F] hover:bg-[#F3EFE6] dark:border-[#2E2A24] dark:text-[#A8A095] cursor-pointer"
          >
            {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Main Studio Body */}
      <div className="flex min-h-0 min-w-0 flex-1 overflow-hidden">
        {/* Left Sidebar / Mobile Slide-Over Saved & Bookmarks List */}
        {leftOpen && (
          <>
            <div
              onClick={() => setLeftOpen(false)}
              className="fixed inset-0 z-40 bg-black/35 md:hidden"
            />
            <aside className="fixed inset-y-0 left-0 z-50 flex w-[86vw] max-w-xs flex-col border-r border-[#E5DFD3] bg-[#FCFBF8] shadow-2xl md:static md:z-auto md:w-72 md:shrink-0 md:shadow-none dark:border-[#2E2A24] dark:bg-[#1C1A17]">
              <div className="flex items-center justify-between border-b border-[#E5DFD3] px-3 py-2 md:hidden dark:border-[#2E2A24]">
                <span className="text-xs font-semibold text-[#1E1B18] dark:text-[#EFECE6]">
                  {t.savedListBtn} ({bookmarks.length + highlights.length})
                </span>
                <button
                  type="button"
                  onClick={() => setLeftOpen(false)}
                  aria-label={t.close}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6E675F] hover:bg-[#EFECE4] dark:text-[#A8A095] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="grid grid-cols-4 border-b border-[#E5DFD3] p-1.5 dark:border-[#2E2A24]">
                <button
                  type="button"
                  onClick={() => setLeftTab('bookmarks')}
                  className={`rounded-md py-1.5 text-[11px] font-medium cursor-pointer ${
                    leftTab === 'bookmarks'
                      ? 'bg-[#EBE6DC] text-[#1E1B18] dark:bg-[#2E2A24] dark:text-[#EFECE6]'
                      : 'text-[#6E675F] dark:text-[#A8A095]'
                  }`}
                >
                  {t.bookmarksTab} ({bookmarks.length})
                </button>
                <button
                  type="button"
                  onClick={() => setLeftTab('highlights')}
                  className={`rounded-md py-1.5 text-[11px] font-medium cursor-pointer ${
                    leftTab === 'highlights'
                      ? 'bg-[#EBE6DC] text-[#1E1B18] dark:bg-[#2E2A24] dark:text-[#EFECE6]'
                      : 'text-[#6E675F] dark:text-[#A8A095]'
                  }`}
                >
                  {t.highlightsTab} ({highlights.length})
                </button>
                <button
                  type="button"
                  onClick={() => setLeftTab('pages')}
                  className={`rounded-md py-1.5 text-[11px] font-medium cursor-pointer ${
                    leftTab === 'pages'
                      ? 'bg-[#EBE6DC] text-[#1E1B18] dark:bg-[#2E2A24] dark:text-[#EFECE6]'
                      : 'text-[#6E675F] dark:text-[#A8A095]'
                  }`}
                >
                  {t.pagesTab}
                </button>
                <button
                  type="button"
                  onClick={() => setLeftTab('outline')}
                  className={`rounded-md py-1.5 text-[11px] font-medium cursor-pointer ${
                    leftTab === 'outline'
                      ? 'bg-[#EBE6DC] text-[#1E1B18] dark:bg-[#2E2A24] dark:text-[#EFECE6]'
                      : 'text-[#6E675F] dark:text-[#A8A095]'
                  }`}
                >
                  {t.outlineTab}
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-3">
                {leftTab === 'bookmarks' && (
                  <>
                    {bookmarks.length === 0 ? (
                      <p className="py-6 text-center text-xs text-[#6E675F] dark:text-[#A8A095]">
                        {t.noBookmarksYet}
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {bookmarks.map((bm) => (
                          <div
                            key={bm.id}
                            className={`group rounded-lg border p-2.5 transition-colors ${
                              bm.page_number === currentPage
                                ? 'border-[#234E3E] bg-[#EEF4F0] dark:border-[#3D7A62] dark:bg-[#1E2E26]'
                                : 'border-[#E5DFD3] bg-white dark:border-[#2E2A24] dark:bg-[#151310]'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  goToPage(bm.page_number);
                                  if (window.innerWidth < 768) setLeftOpen(false);
                                }}
                                className="min-w-0 flex-1 text-left cursor-pointer"
                              >
                                <div className="flex items-center gap-1.5 text-[11px] text-[#6E675F] dark:text-[#A8A095]">
                                  <span
                                    className={`h-2 w-2 rounded-full ${BOOKMARK_DOT_COLORS[bm.color]}`}
                                  />
                                  <span className="font-mono-tabular">
                                    {t.pageWord} {bm.page_number}
                                  </span>
                                </div>
                                <p className="mt-1 line-clamp-2 text-xs font-semibold text-[#1E1B18] dark:text-[#EFECE6]">
                                  {bm.label}
                                </p>
                                {bm.note && (
                                  <p className="mt-0.5 line-clamp-2 text-[11px] text-[#6E675F] dark:text-[#A8A095]">
                                    {bm.note}
                                  </p>
                                )}
                              </button>

                              <div className="flex shrink-0 items-center gap-0.5 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingBookmark(bm);
                                    setBookmarkModalOpen(true);
                                  }}
                                  aria-label="Edit"
                                  className="rounded p-1.5 text-[#6E675F] hover:bg-[#EFECE4] cursor-pointer"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteBookmark(bm.id)}
                                  aria-label="Delete"
                                  className="rounded p-1.5 text-[#6E675F] hover:text-red-700 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}

                {leftTab === 'highlights' && (
                  <>
                    {highlights.length === 0 ? (
                      <p className="py-6 text-center text-xs text-[#6E675F] dark:text-[#A8A095]">
                        {t.noHighlightsYet}
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {highlights.map((hl) => {
                          const isBookmarkedLine = bookmarks.some(
                            (b) =>
                              b.page_number === hl.page_number &&
                              b.label === hl.selected_text.slice(0, 90)
                          );
                          return (
                            <div
                              key={hl.id}
                              className="group rounded-lg border border-[#E5DFD3] bg-white p-2.5 dark:border-[#2E2A24] dark:bg-[#151310]"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    goToPage(hl.page_number);
                                    if (window.innerWidth < 768) setLeftOpen(false);
                                  }}
                                  className="min-w-0 flex-1 text-left cursor-pointer"
                                >
                                  <div className="flex items-center gap-1.5 text-[11px] text-[#6E675F] dark:text-[#A8A095]">
                                    <span
                                      style={{ backgroundColor: hl.color }}
                                      className="h-2.5 w-2.5 rounded-full border border-black/15"
                                    />
                                    <span className="font-mono-tabular">
                                      {t.pageWord} {hl.page_number}
                                    </span>
                                  </div>
                                  <p className="mt-1 line-clamp-3 text-xs text-[#1E1B18] dark:text-[#EFECE6]">
                                    {hl.selected_text}
                                  </p>
                                </button>
                                <div className="flex shrink-0 items-center gap-0.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleBookmarkSelectedText(hl.selected_text, hl.page_number)
                                    }
                                    title={
                                      isBookmarkedLine ? t.bookmarkedSelection : t.bookmarkSelection
                                    }
                                    aria-label={t.bookmarkSelection}
                                    className={`rounded p-1.5 cursor-pointer ${
                                      isBookmarkedLine
                                        ? 'text-[#B45309] dark:text-amber-400'
                                        : 'text-[#6E675F] hover:text-[#B45309]'
                                    }`}
                                  >
                                    <Bookmark
                                      className="h-3.5 w-3.5"
                                      fill={isBookmarkedLine ? 'currentColor' : 'none'}
                                    />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteHighlight(hl.id)}
                                    aria-label="Delete highlight"
                                    className="rounded p-1.5 text-[#6E675F] sm:opacity-0 sm:group-hover:opacity-100 hover:text-red-700 cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}

              {leftTab === 'pages' && pdfProxy && (
                <div className="grid grid-cols-2 gap-2">
                  {Array.from({ length: numPages }, (_, i) => i + 1).map((pg) => (
                    <PageThumbnail
                      key={pg}
                      pdf={pdfProxy}
                      pageNumber={pg}
                      isActive={pg === currentPage}
                      hasBookmark={bookmarkedPageSet.has(pg)}
                      onSelect={() => {
                        goToPage(pg);
                        if (window.innerWidth < 768) setLeftOpen(false);
                      }}
                    />
                  ))}
                </div>
              )}

              {leftTab === 'outline' && (
                <>
                  {outline.length === 0 ? (
                    <div className="py-6 text-center text-xs text-[#6E675F] dark:text-[#A8A095]">
                      <List className="mx-auto mb-2 h-5 w-5 opacity-60" />
                      <p>{t.noOutline}</p>
                    </div>
                  ) : (
                    <ul className="space-y-1">
                      {outline.map((item, idx) => (
                        <li key={idx}>
                          <button
                            type="button"
                            disabled={!item.pageNumber}
                            onClick={() => {
                              if (item.pageNumber) {
                                goToPage(item.pageNumber);
                                if (window.innerWidth < 768) setLeftOpen(false);
                              }
                            }}
                            className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-xs text-[#1E1B18] hover:bg-[#EFECE4] disabled:opacity-50 dark:text-[#EFECE6] dark:hover:bg-[#26221D] cursor-pointer"
                          >
                            <span className="truncate">{item.title}</span>
                            {item.pageNumber && (
                              <span className="ml-2 font-mono-tabular text-[11px] text-[#6E675F]">
                                {item.pageNumber}
                              </span>
                            )}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
              </div>
            </aside>
          </>
        )}

        {/* Center Isolated PDF Scroll Viewport (Continuous multi-page scroll + Top-of-page jump) */}
        <section
          ref={viewportContainerRef}
          onScroll={handleViewportScroll}
          onClick={() => setActiveHighlightBar(null)}
          className="relative min-h-0 min-w-0 flex-1 overflow-auto overscroll-contain p-4 sm:p-8 touch-pan-x touch-pan-y"
        >
          {pdfLoading ? (
            <div className="flex h-full flex-col items-center justify-center gap-2.5 text-xs text-[#6E675F] dark:text-[#A8A095]">
              <Loader2 className="h-6 w-6 animate-spin text-[#234E3E]" />
              {pdfLoadProgress !== null && (
                <span className="font-mono-tabular">
                  {t.loadingPdfProgress} {pdfLoadProgress}%
                </span>
              )}
            </div>
          ) : pdfError ? (
            <div className="mx-auto max-w-md rounded-xl border border-red-200 bg-[#FCFBF8] p-6 text-center text-sm text-red-700">
              {pdfError}
            </div>
          ) : viewMode === 'pdf' && pdfProxy ? (
            <div className="mx-auto flex w-fit flex-col items-center gap-5 pb-10">
              {Array.from({ length: numPages }, (_, i) => i + 1).map((pg) => (
                <PdfPageSurface
                  key={pg}
                  pdfProxy={pdfProxy}
                  pageNumber={pg}
                  zoom={zoom}
                  shouldRender={Math.abs(pg - currentPage) <= 3}
                  defaultSize={pageSizesRef.current[pg] ?? defaultPageSize}
                  pageHighlights={highlights.filter((h) => h.page_number === pg)}
                  activeHighlightColor={activeHighlightColor}
                  activeStyleType={activeStyleType}
                  areaDrawMode={areaDrawMode}
                  highlighterCursor={highlighterCursor}
                  searchTerm={searchTerm}
                  pageWordLabel={t.pageWord}
                  areaLabel={t.areaLabel}
                  pinchActiveRef={pinchRef}
                  onPageSizeMeasured={handlePageSizeMeasured}
                  onSaveHighlight={saveHighlight}
                  onOpenHighlightBar={handleOpenHighlightBarFromPage}
                  onSelectionSnapshot={handleSelectionSnapshot}
                />
              ))}
            </div>
          ) : (
            <div className="mx-auto flex max-w-2xl flex-col gap-6 pb-12">
              {Array.from({ length: numPages }, (_, i) => i + 1).map((pg) => {
                const pageText = extractedPages.find((p) => p.pageNumber === pg);
                const isOcrBusy = ocrLoadingPage === pg;
                return (
                  <article
                    key={pg}
                    data-reader-page={pg}
                    style={{ ['--hl-selection-color' as string]: `${activeHighlightColor}66` }}
                    onMouseUp={(e) => {
                      if (e.detail >= 2) return;
                      void handleTextModeHighlight(pg, e);
                    }}
                    onDoubleClick={(e) => {
                      const sel = window.getSelection();
                      const selectedWord = sel?.toString().trim();
                      if (selectedWord) {
                        const range = sel!.getRangeAt(0);
                        const rect = range.getBoundingClientRect();
                        sel!.removeAllRanges();
                        void saveHighlight(
                          pg,
                          selectedWord,
                          [],
                          rect.left + rect.width / 2,
                          rect.top - 14
                        );
                        return;
                      }
                      const p = (e.target as HTMLElement).closest('p');
                      if (p?.textContent?.trim()) {
                        void saveHighlight(pg, p.textContent.trim(), [], e.clientX, e.clientY - 18);
                      }
                    }}
                    onTouchEnd={(e) => void handleTextModeHighlight(pg, e)}
                    className={`rounded-xl border p-8 sm:p-12 shadow-sm touch-manipulation cursor-text ${paperStyles[paperTone]}`}
                  >
                    <div className="mb-6 flex items-center justify-between gap-3 border-b border-current/10 pb-3 text-xs opacity-75">
                      <span className="truncate font-medium">{doc.title}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        {pageText && pageText.rawText.trim() && (
                          <button
                            type="button"
                            onMouseUp={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              void copyToClipboard(pageText.rawText);
                            }}
                            className="inline-flex items-center gap-1 rounded border border-current/20 px-2 py-0.5 text-[11px] font-medium hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                          >
                            <Copy className="h-3 w-3" />
                            <span>{t.copyText}</span>
                          </button>
                        )}
                        <span className="font-mono-tabular">
                          {pg} / {numPages}
                        </span>
                      </div>
                    </div>

                    {!pageText || pageText.paragraphs.length === 0 ? (
                      <div className="py-6 text-center">
                        <p className="text-sm opacity-65">{t.noTextExtractedYet}</p>
                        <button
                          type="button"
                          disabled={ocrLoadingPage !== null}
                          onClick={() => void handleExtractPageWithAi(pg)}
                          className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#234E3E] px-3.5 py-2 text-xs font-medium text-[#FCFBF8] hover:bg-[#1B3D30] disabled:opacity-50 cursor-pointer"
                        >
                          {isOcrBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="h-3.5 w-3.5" />
                          )}
                          <span>{isOcrBusy ? t.extractingText : t.extractTextAi}</span>
                        </button>
                      </div>
                    ) : (
                      <div
                        className="font-reader-serif space-y-5 leading-relaxed"
                        style={{ fontSize: `${fontSize}px` }}
                      >
                        {pageText.paragraphs.map((para, idx) => (
                          <p key={idx}>{renderParagraphWithHighlightsAndSearch(para, pg)}</p>
                        ))}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Sidebar: AI Companion */}
        {rightOpen && (
          <aside className="flex w-80 shrink-0 flex-col border-l border-[#E5DFD3] bg-[#FCFBF8] dark:border-[#2E2A24] dark:bg-[#1C1A17]">
            <div className="flex items-center justify-between border-b border-[#E5DFD3] px-4 py-3 dark:border-[#2E2A24]">
              <span className="text-xs font-semibold text-[#1E1B18] dark:text-[#EFECE6]">
                {t.aiAssistant}
              </span>
              <div className="flex items-center gap-3">
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => void handleClearChat()}
                    className="text-[11px] text-[#6E675F] hover:text-[#1E1B18] dark:text-[#A8A095] cursor-pointer"
                  >
                    {t.clearChat}
                  </button>
                )}
                <button
                  type="button"
                  disabled={aiAnalyzing || extractedPages.length === 0}
                  onClick={() => void handleAnalyzeWithAi()}
                  className="rounded-md bg-[#234E3E] px-2.5 py-1 text-[11px] font-medium text-[#FCFBF8] hover:bg-[#1B3D30] disabled:opacity-50 cursor-pointer"
                >
                  {aiAnalyzing ? t.analyzing : aiAnalysis ? t.reanalyze : t.analyzeWithAi}
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              {aiError && (
                <p className="rounded border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] text-red-700">
                  {aiError}
                </p>
              )}

              {aiAnalysis && (
                <div className="space-y-3 border-b border-[#E5DFD3] pb-4 dark:border-[#2E2A24]">
                  <p className="text-xs leading-relaxed text-[#1E1B18] dark:text-[#EFECE6]">
                    {aiAnalysis.summary}
                  </p>
                  <ul className="space-y-1">
                    {aiAnalysis.keyTakeaways.map((point, idx) => (
                      <li
                        key={idx}
                        className="text-[11px] leading-relaxed text-[#6E675F] dark:text-[#A8A095]"
                      >
                        • {point}
                      </li>
                    ))}
                  </ul>
                  {aiAnalysis.suggestedBookmarks?.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      {aiAnalysis.suggestedBookmarks.map((sb, idx) => {
                        const saved = bookmarks.some(
                          (b) => b.page_number === sb.page && b.label === sb.title
                        );
                        return (
                          <div
                            key={idx}
                            className="flex items-center justify-between gap-2 rounded-md border border-[#E5DFD3] bg-white px-2.5 py-1.5 dark:border-[#2E2A24] dark:bg-[#151310]"
                          >
                            <button
                              type="button"
                              onClick={() => goToPage(sb.page)}
                              className="min-w-0 flex-1 text-left cursor-pointer"
                            >
                              <span className="font-mono-tabular text-[10px] text-[#234E3E] dark:text-[#6EE7B7]">
                                p.{sb.page}
                              </span>{' '}
                              <span className="truncate text-[11px] font-medium text-[#1E1B18] dark:text-[#EFECE6]">
                                {sb.title}
                              </span>
                            </button>
                            <button
                              type="button"
                              disabled={saved}
                              onClick={() =>
                                void handleQuickSaveSuggestedBookmark(sb.page, sb.title, sb.reason)
                              }
                              className="shrink-0 text-[10px] font-medium text-[#234E3E] disabled:opacity-45 dark:text-[#6EE7B7] cursor-pointer"
                            >
                              {saved ? t.savedBadge : t.saveAsBookmark}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-2.5">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-lg px-3 py-2 text-xs leading-relaxed ${
                      msg.role === 'user'
                        ? 'ml-6 bg-[#234E3E] text-[#FCFBF8]'
                        : 'mr-2 border border-[#E5DFD3] bg-white text-[#1E1B18] dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]'
                    }`}
                  >
                    {msg.role === 'assistant'
                      ? renderMessageWithClickablePages(msg.content)
                      : msg.content}
                  </div>
                ))}
                {askingAi && (
                  <div className="flex items-center gap-2 text-xs text-[#6E675F]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#234E3E]" />
                  </div>
                )}
              </div>
            </div>

            <form
              onSubmit={handleAskAi}
              className="flex items-center gap-2 border-t border-[#E5DFD3] p-3 dark:border-[#2E2A24]"
            >
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={t.askPdfPlaceholder}
                className="h-9 flex-1 rounded-lg border border-[#E5DFD3] bg-white px-3 text-xs text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
              />
              <button
                type="submit"
                disabled={askingAi || !question.trim()}
                aria-label={t.sendQuestion}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#234E3E] text-[#FCFBF8] hover:bg-[#1B3D30] disabled:opacity-50 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </aside>
        )}
      </div>

      {/* Mobile-Friendly Selection Action Bar (keeps mobile selection handles alive until user taps Copy, Bookmark, or Color) */}
      {pendingSelection && !activeHighlightBar && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="fixed bottom-4 left-1/2 z-40 flex max-w-[94vw] -translate-x-1/2 flex-wrap items-center justify-center gap-1.5 rounded-xl border border-[#DCD5C7] bg-[#FCFBF8] px-3 py-2 shadow-xl dark:border-[#2E2A24] dark:bg-[#1C1A17]"
        >
          <button
            type="button"
            onClick={() => {
              const snap = pendingSelection;
              void copyToClipboard(snap.text);
              window.getSelection()?.removeAllRanges();
              setPendingSelection(null);
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#234E3E] px-3 text-xs font-semibold text-[#FCFBF8] hover:bg-[#1B3D30] whitespace-nowrap cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" />
            <span>{t.copyText}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const snap = pendingSelection;
              window.getSelection()?.removeAllRanges();
              setPendingSelection(null);
              void saveHighlight(snap.pageNumber, snap.text, snap.rects, snap.x, snap.y);
              void handleBookmarkSelectedText(snap.text, snap.pageNumber);
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#B45309] px-3 text-xs font-semibold text-white hover:bg-[#92400E] whitespace-nowrap cursor-pointer"
          >
            <Bookmark className="h-3.5 w-3.5" />
            <span>{t.bookmarkSelection}</span>
          </button>

          <span className="h-5 w-px bg-[#E5DFD3] dark:bg-[#2E2A24]" />

          {highlightColors.map((hex) => (
            <button
              key={hex}
              type="button"
              onClick={() => {
                const snap = pendingSelection;
                setActiveHighlightColor(hex);
                window.getSelection()?.removeAllRanges();
                setPendingSelection(null);
                void saveHighlight(snap.pageNumber, snap.text, snap.rects, snap.x, snap.y, hex);
              }}
              style={{ backgroundColor: hex }}
              aria-label={`Color ${hex}`}
              className="h-7 w-7 rounded-full border border-black/20 transition-transform active:scale-95 cursor-pointer"
            />
          ))}

          <button
            type="button"
            onClick={() => {
              window.getSelection()?.removeAllRanges();
              setPendingSelection(null);
            }}
            aria-label={t.close}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6E675F] hover:text-[#1E1B18] dark:text-[#A8A095] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Floating Copy, Color, Style & 1-Tap Bookmark Bar (appears after highlight/color) */}
      {activeHighlightBar && activeHighlight && (() => {
        const isBookmarkedLine = bookmarks.some(
          (b) =>
            b.page_number === activeHighlight.page_number &&
            b.label === activeHighlight.selected_text.slice(0, 90)
        );
        return (
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              ['--bar-x' as string]: `${activeHighlightBar.x}px`,
              ['--bar-y' as string]: `${activeHighlightBar.y}px`,
            }}
            className="fixed bottom-4 left-1/2 z-40 flex max-w-[95vw] -translate-x-1/2 flex-wrap items-center justify-center gap-1.5 rounded-xl border border-[#DCD5C7] bg-[#FCFBF8] px-2.5 py-2 shadow-xl sm:bottom-auto sm:left-(--bar-x) sm:top-(--bar-y) sm:-translate-y-full dark:border-[#2E2A24] dark:bg-[#1C1A17]"
          >
            <button
              type="button"
              onClick={() => void copyToClipboard(activeHighlight.selected_text)}
              className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#234E3E] px-2.5 text-xs font-semibold text-[#FCFBF8] hover:bg-[#1B3D30] whitespace-nowrap cursor-pointer"
            >
              {copiedNotice ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copiedNotice ? t.copiedText : t.copyText}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                void handleBookmarkSelectedText(
                  activeHighlight.selected_text,
                  activeHighlight.page_number
                )
              }
              className={`inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                isBookmarkedLine
                  ? 'bg-[#EEF4F0] text-[#234E3E] dark:bg-[#1E2E26] dark:text-[#6EE7B7]'
                  : 'bg-[#B45309] text-white hover:bg-[#92400E]'
              }`}
            >
              {isBookmarkedLine ? (
                <BookmarkCheck className="h-3.5 w-3.5" />
              ) : (
                <Bookmark className="h-3.5 w-3.5" />
              )}
              <span>{isBookmarkedLine ? t.bookmarkedSelection : t.bookmarkSelection}</span>
            </button>

            <span className="h-4 w-px bg-[#E5DFD3] dark:bg-[#2E2A24]" />

            <button
              type="button"
              onClick={() =>
                void handleUpdateHighlight(activeHighlight.id, { style_type: 'highlight' })
              }
              title={t.highlightStyle}
              className={`flex h-7 w-7 items-center justify-center rounded transition-colors cursor-pointer ${
                (activeHighlight.style_type ?? 'highlight') === 'highlight'
                  ? 'bg-[#EBE6DC] text-[#1E1B18] dark:bg-[#2E2A24] dark:text-[#EFECE6]'
                  : 'text-[#6E675F] hover:text-[#1E1B18] dark:text-[#A8A095]'
              }`}
            >
              <Highlighter className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => void handleUpdateHighlight(activeHighlight.id, { style_type: 'text' })}
              title={t.textColorStyle}
              className={`flex h-7 w-7 items-center justify-center rounded transition-colors cursor-pointer ${
                activeHighlight.style_type === 'text'
                  ? 'bg-[#EBE6DC] text-[#1E1B18] dark:bg-[#2E2A24] dark:text-[#EFECE6]'
                  : 'text-[#6E675F] hover:text-[#1E1B18] dark:text-[#A8A095]'
              }`}
            >
              <Baseline className="h-3.5 w-3.5" />
            </button>

            <span className="h-4 w-px bg-[#E5DFD3] dark:bg-[#2E2A24]" />

            {highlightColors.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => void handleUpdateHighlight(activeHighlight.id, { color: hex })}
                style={{ backgroundColor: hex }}
                aria-label={`Color ${hex}`}
                className={`h-6 w-6 rounded-full border transition-transform cursor-pointer ${
                  activeHighlight.color === hex
                    ? 'scale-115 border-[#1E1B18] ring-1 ring-[#1E1B18] dark:border-white dark:ring-white'
                    : 'border-black/20 hover:scale-110'
                }`}
              />
            ))}
            <button
              type="button"
              onClick={() => colorPickerRef.current?.click()}
              title={t.addColor}
              aria-label={t.addColor}
              className="flex h-6 w-6 items-center justify-center rounded-full border border-dashed border-[#8A8277] text-[#6E675F] hover:text-[#1E1B18] dark:text-[#A8A095] cursor-pointer"
            >
              <Plus className="h-3 w-3" />
            </button>
            <span className="h-4 w-px bg-[#E5DFD3] dark:bg-[#2E2A24]" />
            <button
              type="button"
              onClick={() => void handleDeleteHighlight(activeHighlight.id)}
              aria-label="Remove color"
              className="flex h-7 w-7 items-center justify-center rounded text-[#6E675F] hover:text-red-600 dark:text-[#A8A095] cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setActiveHighlightBar(null)}
              aria-label={t.close}
              className="flex h-7 w-7 items-center justify-center rounded text-[#6E675F] hover:text-[#1E1B18] dark:text-[#A8A095] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })()}

      {/* Selectable Image/OCR Page Text Modal */}
      {imageTextSheetPage !== null && (() => {
        const pageData = extractedPages.find((p) => p.pageNumber === imageTextSheetPage);
        const isExtracting = ocrLoadingPage === imageTextSheetPage;
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
            onClick={() => setImageTextSheetPage(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[82dvh] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-[#E5DFD3] bg-[#FCFBF8] shadow-2xl dark:border-[#2E2A24] dark:bg-[#1C1A17]"
            >
              <div className="flex items-center justify-between border-b border-[#E5DFD3] px-5 py-3.5 dark:border-[#2E2A24]">
                <div>
                  <h3 className="font-reader-serif text-base font-semibold text-[#1E1B18] dark:text-[#EFECE6]">
                    {t.imageTextSheetTitle}
                  </h3>
                  <p className="font-mono-tabular text-[11px] text-[#6E675F] dark:text-[#A8A095]">
                    {doc.title} · {t.pageWord} {imageTextSheetPage}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {pageData && pageData.rawText.trim() && (
                    <button
                      type="button"
                      onClick={() => void copyToClipboard(pageData.rawText)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#234E3E] px-3 text-xs font-semibold text-[#FCFBF8] hover:bg-[#1B3D30] cursor-pointer"
                    >
                      {copiedNotice ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>{copiedNotice ? t.copiedText : t.copyText}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setImageTextSheetPage(null)}
                    aria-label={t.close}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6E675F] hover:bg-[#EFECE4] dark:text-[#A8A095] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto p-5">
                {isExtracting ? (
                  <div className="flex flex-col items-center justify-center gap-3 py-12 text-xs text-[#6E675F] dark:text-[#A8A095]">
                    <Loader2 className="h-6 w-6 animate-spin text-[#234E3E]" />
                    <span>{t.extractingText}</span>
                  </div>
                ) : !pageData || !pageData.rawText.trim() ? (
                  <div className="py-10 text-center">
                    <p className="text-xs text-[#6E675F] dark:text-[#A8A095]">
                      {t.noTextExtractedYet}
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleExtractPageWithAi(imageTextSheetPage)}
                      className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#234E3E] px-3.5 py-2 text-xs font-medium text-[#FCFBF8] hover:bg-[#1B3D30] cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>{t.extractTextAi}</span>
                    </button>
                  </div>
                ) : (
                  <div className="font-reader-serif select-text space-y-4 text-[15px] leading-relaxed text-[#1E1B18] dark:text-[#EFECE6]">
                    {pageData.paragraphs.map((para, idx) => (
                      <p key={idx}>{para}</p>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {bookmarkModalOpen && (
        <BookmarkModal
          lang={lang}
          pageNumber={editingBookmark ? editingBookmark.page_number : currentPage}
          initialBookmark={editingBookmark}
          onClose={() => {
            setBookmarkModalOpen(false);
            setEditingBookmark(null);
          }}
          onSave={handleSaveBookmark}
        />
      )}
    </div>
  );
}
