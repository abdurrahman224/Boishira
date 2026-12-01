import { useCallback, useEffect, useRef, useState } from 'react';
import { TopBar } from './components/TopBar';
import { LibraryView } from './components/LibraryView';
import { PdfReaderView } from './components/PdfReaderView';
import { ImportUrlModal } from './components/ImportUrlModal';
import { ImageBookModal } from './components/ImageBookModal';
import { UploadProgressModal } from './components/UploadProgressModal';
import type {
  AiMessageRecord,
  BookmarkRecord,
  ExtractedPageText,
  HighlightRecord,
  LangCode,
  NavSection,
  PdfDocumentRecord,
} from './types';

export default function App() {
  const [lang, setLang] = useState<LangCode>('en');
  const [darkMode, setDarkMode] = useState(false);
  const [activeNav, setActiveNav] = useState<NavSection>('library');

  const [documents, setDocuments] = useState<PdfDocumentRecord[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const [uploadState, setUploadState] = useState<{
    fileName: string;
    progress: number;
    finalizing: boolean;
  } | null>(null);
  const [bannerError, setBannerError] = useState('');
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [imageBookState, setImageBookState] = useState<{ open: boolean; files: File[] }>({
    open: false,
    files: [],
  });

  const [activeReaderData, setActiveReaderData] = useState<{
    document: PdfDocumentRecord;
    bookmarks: BookmarkRecord[];
    messages: AiMessageRecord[];
    highlights: HighlightRecord[];
    ocrPages: ExtractedPageText[];
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const fetchDocuments = useCallback(async () => {
    setLoadingDocs(true);
    setBannerError('');
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.set('search', searchQuery.trim());
      if (activeNav === 'bookmarked' || selectedCategory === 'Bookmarked') {
        params.set('starred', 'true');
      }
      if (
        selectedCategory !== 'All' &&
        selectedCategory !== 'Bookmarked' &&
        selectedCategory !== 'Free' &&
        selectedCategory !== 'Uploaded'
      ) {
        params.set('category', selectedCategory);
      }

      const res = await fetch(`/api/documents?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load PDFs.');
      let list = (data.documents ?? []) as PdfDocumentRecord[];
      if (activeNav === 'catalog' || selectedCategory === 'Free') {
        list = list.filter((d) => d.source_type === 'library');
      } else if (selectedCategory === 'Uploaded') {
        list = list.filter((d) => d.source_type !== 'library');
      }
      setDocuments(list);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Unable to fetch library.');
    } finally {
      setLoadingDocs(false);
    }
  }, [searchQuery, selectedCategory, activeNav]);

  useEffect(() => {
    void fetchDocuments();
  }, [fetchDocuments]);

  const handleSelectNav = (nav: NavSection) => {
    setActiveReaderData(null);
    setActiveNav(nav);
    if (nav === 'bookmarked') {
      setSelectedCategory('Bookmarked');
    } else if (nav === 'catalog') {
      setSelectedCategory('Free');
    } else {
      setSelectedCategory('All');
    }
  };

  const handleOpenDocument = async (doc: PdfDocumentRecord) => {
    setBannerError('');
    try {
      const res = await fetch(`/api/documents/${doc.id}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to open document.');
      setActiveReaderData({
        document: data.document as PdfDocumentRecord,
        bookmarks: (data.bookmarks ?? []) as BookmarkRecord[],
        messages: (data.messages ?? []) as AiMessageRecord[],
        highlights: (data.highlights ?? []) as HighlightRecord[],
        ocrPages: (data.ocrPages ?? []) as ExtractedPageText[],
      });
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Unable to open PDF.');
    }
  };

  const parseSafeJson = async <T,>(res: Response): Promise<{ ok: boolean; data: T | null; rawText: string }> => {
    const rawText = await res.text();
    if (!rawText) return { ok: res.ok, data: null, rawText: '' };
    try {
      return { ok: res.ok, data: JSON.parse(rawText) as T, rawText };
    } catch {
      return { ok: res.ok, data: null, rawText };
    }
  };

  const revealUploadedDocumentInLibrary = useCallback((doc: PdfDocumentRecord) => {
    setSearchQuery('');
    setActiveNav('library');
    setSelectedCategory((prev) => (prev === 'Uploaded' ? 'Uploaded' : 'All'));
    setDocuments((prev) => [doc, ...prev.filter((d) => d.id !== doc.id)]);
  }, []);

  const handleUploadFile = async (file: File) => {
    setBannerError('');
    const maxBytes = 250 * 1024 * 1024;
    if (file.size < 5) {
      setBannerError(lang === 'bn' ? 'পিডিএফ ফাইলটি খালি বা অবৈধ।' : 'Selected PDF file is empty or invalid.');
      return;
    }
    if (file.size > maxBytes) {
      setBannerError(lang === 'bn' ? 'পিডিএফ ফাইল ২৫০ মেগাবাইটের বেশি হতে পারবে না।' : 'PDF file exceeds 250 MB limit.');
      return;
    }

    const controller = new AbortController();
    uploadAbortRef.current = controller;
    setUploadState({ fileName: file.name, progress: 0, finalizing: false });
    let activeUploadId: string | null = null;

    try {
      const initRes = await fetch('/api/documents/upload/init', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          fileName: file.name,
          fileSize: file.size,
        }),
      });
      const initParsed = await parseSafeJson<{
        uploadId?: string;
        chunkSize?: number;
        error?: string;
      }>(initRes);

      if (!initRes.ok || !initParsed.data?.uploadId) {
        throw new Error(
          initParsed.data?.error ||
            (lang === 'bn'
              ? `আপলোড শুরু করা যায়নি (HTTP ${initRes.status})।`
              : `Could not start upload (HTTP ${initRes.status}).`)
        );
      }

      const uploadId = initParsed.data.uploadId;
      activeUploadId = uploadId;
      const chunkSize = Math.max(256 * 1024, Math.min(1024 * 1024, initParsed.data.chunkSize ?? 1024 * 1024));

      let offset = 0;
      while (offset < file.size) {
        const end = Math.min(file.size, offset + chunkSize);
        const slice = file.slice(offset, end);

        let chunkOk = false;
        let lastChunkError = '';
        for (let attempt = 0; attempt < 3; attempt++) {
          if (controller.signal.aborted) {
            throw new DOMException('Aborted', 'AbortError');
          }
          try {
            const chunkRes = await fetch(`/api/documents/upload/${uploadId}/chunk`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/octet-stream',
                'x-chunk-offset': String(offset),
              },
              signal: controller.signal,
              body: slice,
            });

            const chunkParsed = await parseSafeJson<{ ok?: boolean; receivedBytes?: number; error?: string }>(
              chunkRes
            );
            if (chunkRes.ok && chunkParsed.data?.ok) {
              chunkOk = true;
              break;
            }
            // If server already persisted this chunk on a previous attempt, advance cleanly
            if (chunkRes.status === 409 && typeof chunkParsed.data?.receivedBytes === 'number' && chunkParsed.data.receivedBytes >= end) {
              chunkOk = true;
              break;
            }
            lastChunkError =
              chunkParsed.data?.error ||
              (lang === 'bn'
                ? `ফাইলের অংশ আপলোড ব্যর্থ হয়েছে (HTTP ${chunkRes.status})।`
                : `Chunk upload failed (HTTP ${chunkRes.status}).`);
            if (chunkRes.status >= 400 && chunkRes.status < 500 && chunkRes.status !== 408) {
              break;
            }
          } catch (err) {
            if (err instanceof DOMException && err.name === 'AbortError') throw err;
            lastChunkError = err instanceof Error ? err.message : 'Network error during upload.';
          }
          await new Promise((r) => setTimeout(r, 300 * (attempt + 1)));
        }

        if (!chunkOk) {
          throw new Error(lastChunkError || 'Chunk upload failed.');
        }

        offset = end;
        const pct = Math.min(99, Math.round((offset / file.size) * 100));
        setUploadState((prev) => (prev ? { ...prev, progress: pct } : prev));
      }

      setUploadState((prev) => (prev ? { ...prev, progress: 100, finalizing: true } : prev));
      const completeRes = await fetch(`/api/documents/upload/${uploadId}/complete`, {
        method: 'POST',
        signal: controller.signal,
      });
      const completeParsed = await parseSafeJson<{ document?: PdfDocumentRecord; error?: string }>(
        completeRes
      );

      if (!completeRes.ok || !completeParsed.data?.document) {
        throw new Error(
          completeParsed.data?.error ||
            (lang === 'bn'
              ? `পিডিএফ সম্পন্ন করা যায়নি (HTTP ${completeRes.status})।`
              : `Upload completion failed (HTTP ${completeRes.status}).`)
        );
      }

      activeUploadId = null;
      const uploadedDoc = completeParsed.data.document;
      setUploadState(null);
      revealUploadedDocumentInLibrary(uploadedDoc);
      await handleOpenDocument(uploadedDoc);
    } catch (err) {
      if (activeUploadId) {
        void fetch(`/api/documents/upload/${activeUploadId}`, { method: 'DELETE' }).catch(() => {});
      }
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        setBannerError(err instanceof Error ? err.message : 'Failed to upload PDF.');
      }
    } finally {
      uploadAbortRef.current = null;
      setUploadState(null);
    }
  };

  const handleImportUrl = async (url: string, title: string) => {
    const res = await fetch('/api/documents/import-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, title }),
    });
    const rawText = await res.text();
    let data: { document?: PdfDocumentRecord; error?: string } = {};
    try {
      data = rawText ? (JSON.parse(rawText) as typeof data) : {};
    } catch {
      throw new Error(`Import failed (HTTP ${res.status}).`);
    }
    if (!res.ok || !data.document) {
      throw new Error(data.error || 'Import failed.');
    }
    revealUploadedDocumentInLibrary(data.document);
    await handleOpenDocument(data.document);
  };

  const handleUpdateDocument = useCallback(
    async (id: string, updates: Partial<PdfDocumentRecord>) => {
      const res = await fetch(`/api/documents/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { document: PdfDocumentRecord };
      setDocuments((prev) => prev.map((d) => (d.id === id ? data.document : d)));
      setActiveReaderData((prev) =>
        prev && prev.document.id === id ? { ...prev, document: data.document } : prev
      );
    },
    []
  );

  const handleToggleStar = async (doc: PdfDocumentRecord) => {
    await handleUpdateDocument(doc.id, { is_starred: doc.is_starred ? 0 : 1 });
    if (activeNav === 'bookmarked' || selectedCategory === 'Bookmarked') {
      await fetchDocuments();
    }
  };

  const handleDeleteDocument = async (doc: PdfDocumentRecord) => {
    const res = await fetch(`/api/documents/${doc.id}`, { method: 'DELETE' });
    if (res.ok) {
      setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F3EC] text-[#1E1B18] dark:bg-[#151310] dark:text-[#EFECE6]">
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,application/pdf,image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          if (files.length > 0) {
            const isImgFile = (f: File) =>
              f.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|avif)$/i.test(f.name);
            const imageFiles = files.filter(isImgFile);
            if (imageFiles.length > 0 && !files[0].name.toLowerCase().endsWith('.pdf')) {
              setImageBookState({ open: true, files: imageFiles });
            } else {
              void handleUploadFile(files[0]);
            }
          }
          e.currentTarget.value = '';
        }}
      />

      <TopBar
        lang={lang}
        activeNav={activeNav}
        isUploading={Boolean(uploadState)}
        onSelectNav={handleSelectNav}
        onTriggerUpload={() => fileInputRef.current?.click()}
      />

      {bannerError && (
        <div className="mx-auto mt-4 max-w-[1440px] px-4 sm:px-6">
          <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700">
            <span>{bannerError}</span>
            <button
              type="button"
              onClick={() => setBannerError('')}
              className="ml-4 font-semibold underline cursor-pointer"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {activeReaderData ? (
        <PdfReaderView
          key={activeReaderData.document.id}
          lang={lang}
          darkMode={darkMode}
          document={activeReaderData.document}
          initialBookmarks={activeReaderData.bookmarks}
          initialMessages={activeReaderData.messages}
          initialHighlights={activeReaderData.highlights}
          initialOcrPages={activeReaderData.ocrPages}
          onBack={() => {
            setActiveReaderData(null);
            void fetchDocuments();
          }}
          onToggleLang={() => setLang((l) => (l === 'en' ? 'bn' : 'en'))}
          onToggleDarkMode={() => setDarkMode((d) => !d)}
          onUpdateDocument={handleUpdateDocument}
        />
      ) : (
        <LibraryView
          lang={lang}
          darkMode={darkMode}
          activeNav={activeNav}
          documents={documents}
          loading={loadingDocs}
          searchQuery={searchQuery}
          selectedCategory={selectedCategory}
          onSearchChange={setSearchQuery}
          onSelectCategory={(cat) => {
            setSelectedCategory(cat);
            if (cat === 'Bookmarked') setActiveNav('bookmarked');
            else if (cat === 'Free') setActiveNav('catalog');
            else setActiveNav('library');
          }}
          onToggleLang={() => setLang((l) => (l === 'en' ? 'bn' : 'en'))}
          onToggleDarkMode={() => setDarkMode((d) => !d)}
          onOpenDocument={handleOpenDocument}
          onRenameDocument={async (doc, title) => {
            await handleUpdateDocument(doc.id, { title });
          }}
          onToggleStar={handleToggleStar}
          onDeleteDocument={handleDeleteDocument}
          onUploadFile={handleUploadFile}
          onOpenImagesModal={(files) =>
            setImageBookState({ open: true, files: files ?? [] })
          }
          onOpenImportUrl={() => setImportModalOpen(true)}
        />
      )}

      {imageBookState.open && (
        <ImageBookModal
          lang={lang}
          initialFiles={imageBookState.files}
          onClose={() => setImageBookState({ open: false, files: [] })}
          onCreated={async (createdDoc) => {
            revealUploadedDocumentInLibrary(createdDoc);
            await handleOpenDocument(createdDoc);
          }}
        />
      )}

      {uploadState && (
        <UploadProgressModal
          lang={lang}
          fileName={uploadState.fileName}
          progress={uploadState.progress}
          finalizing={uploadState.finalizing}
          onCancel={() => uploadAbortRef.current?.abort()}
        />
      )}

      {importModalOpen && (
        <ImportUrlModal
          lang={lang}
          onClose={() => setImportModalOpen(false)}
          onImport={handleImportUrl}
        />
      )}
    </div>
  );
}
