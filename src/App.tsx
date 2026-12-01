import { useCallback, useEffect, useRef, useState } from 'react';
import { TopBar } from './components/TopBar';
import { LibraryView } from './components/LibraryView';
import { PdfReaderView } from './components/PdfReaderView';
import { ImportUrlModal, type ImportUrlMetadata } from './components/ImportUrlModal';
import { ImageBookModal } from './components/ImageBookModal';
import { UploadProgressModal } from './components/UploadProgressModal';
import { AuthModal } from './components/AuthModal';
import {
  PdfUploadDetailsModal,
  type UploadMetadataOptions,
} from './components/PdfUploadDetailsModal';
import { AuthorStudioView } from './components/AuthorStudioView';
import { AdminPanelView } from './components/AdminPanelView';
import { AccountPanel } from './components/AccountPanel';
import type { AcademicProfile } from './constants/academics';
import { apiFetchJson, authFetch, parseSafeJson, setAuthToken } from './utils/api';
import type {
  AiMessageRecord,
  BookmarkRecord,
  ExtractedPageText,
  HighlightRecord,
  LangCode,
  NavSection,
  PdfDocumentRecord,
  UserProfile,
  UserRole,
} from './types';

export default function App() {
  const [lang, setLang] = useState<LangCode>('en');
  const [darkMode, setDarkMode] = useState(false);
  const [activeNav, setActiveNav] = useState<NavSection>('library');

  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [adminSetupRequired, setAdminSetupRequired] = useState(false);
  const [authModal, setAuthModal] = useState<{
    open: boolean;
    defaultRole: UserRole;
    reasonMessage?: string;
  }>({
    open: false,
    defaultRole: 'user',
  });

  const [documents, setDocuments] = useState<PdfDocumentRecord[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const [pendingUploadFile, setPendingUploadFile] = useState<File | null>(null);
  const [uploadState, setUploadState] = useState<{
    fileName: string;
    progress: number;
    finalizing: boolean;
  } | null>(null);
  const [bannerError, setBannerError] = useState('');
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [imageBookState, setImageBookState] = useState<{
    open: boolean;
    files: File[];
    initialMode: 'upload' | 'camera';
  }>({
    open: false,
    files: [],
    initialMode: 'upload',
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
  const afterLoginActionRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const refreshAuthStatus = useCallback(async () => {
    try {
      const data = await apiFetchJson<{
        user?: UserProfile | null;
        adminSetupRequired?: boolean;
        error?: string;
      }>('/api/auth/me');
      setCurrentUser(data.user ?? null);
      setAdminSetupRequired(Boolean(data.adminSetupRequired));
    } catch {
      // ignore startup warmup noise
    }
  }, []);

  useEffect(() => {
    void refreshAuthStatus();
  }, [refreshAuthStatus]);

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

      const qs = params.toString();
      const data = await apiFetchJson<{ documents?: PdfDocumentRecord[]; error?: string }>(
        qs ? `/api/documents?${qs}` : '/api/documents'
      );
      let list = (data.documents ?? []) as PdfDocumentRecord[];
      if (activeNav === 'catalog' || selectedCategory === 'Free') {
        list = list.filter(
          (d) => d.visibility === 'public' && d.approval_status === 'approved'
        );
      } else if (selectedCategory === 'Uploaded') {
        list = list.filter((d) => d.source_type !== 'library');
      }
      setDocuments(list);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Unable to fetch library.');
    } finally {
      setLoadingDocs(false);
    }
  }, [searchQuery, selectedCategory, activeNav, currentUser?.id, currentUser?.role]);

  useEffect(() => {
    void fetchDocuments();
  }, [fetchDocuments]);

  const requireSignedInThen = useCallback(
    (action: () => void, defaultRole: UserRole = 'user') => {
      if (currentUser) {
        action();
        return;
      }
      afterLoginActionRef.current = action;
      setAuthModal({
        open: true,
        defaultRole,
        reasonMessage:
          lang === 'bn'
            ? 'বই আপলোড বা তৈরি করতে আপনার শিক্ষার্থী / লেখক অ্যাকাউন্টে লগইন করুন।'
            : 'Please sign in or create an account to upload or publish books.',
      });
    },
    [currentUser, lang]
  );

  const handleSelectNav = (nav: NavSection) => {
    setActiveReaderData(null);
    if (nav === 'author' && currentUser?.role !== 'author' && currentUser?.role !== 'admin') {
      setAuthModal({ open: true, defaultRole: 'author' });
      return;
    }
    if (nav === 'admin' && currentUser?.role !== 'admin') {
      setAuthModal({ open: true, defaultRole: 'admin' });
      return;
    }
    if (nav === 'account' && !currentUser) {
      setAuthModal({ open: true, defaultRole: 'user' });
      return;
    }

    setActiveNav(nav);
    if (nav === 'bookmarked') {
      setSelectedCategory('Bookmarked');
    } else if (nav === 'catalog') {
      setSelectedCategory('Free');
    } else if (nav === 'library') {
      setSelectedCategory('All');
    }
  };

  const handleOpenDocument = async (doc: PdfDocumentRecord) => {
    setBannerError('');
    try {
      const data = await apiFetchJson<{
        document?: PdfDocumentRecord;
        bookmarks?: BookmarkRecord[];
        messages?: AiMessageRecord[];
        highlights?: HighlightRecord[];
        ocrPages?: ExtractedPageText[];
        error?: string;
      }>(`/api/documents/${doc.id}`);
      if (!data.document) throw new Error('Failed to open document.');
      setActiveReaderData({
        document: data.document,
        bookmarks: data.bookmarks ?? [],
        messages: data.messages ?? [],
        highlights: data.highlights ?? [],
        ocrPages: data.ocrPages ?? [],
      });
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Unable to open PDF.');
    }
  };

  const revealUploadedDocumentInLibrary = useCallback((doc: PdfDocumentRecord) => {
    setSearchQuery('');
    setActiveNav((prev) => (prev === 'author' ? 'author' : 'library'));
    setSelectedCategory((prev) => (prev === 'Uploaded' ? 'Uploaded' : 'All'));
    setDocuments((prev) => [doc, ...prev.filter((d) => d.id !== doc.id)]);
  }, []);

  const beginFileUploadPrompt = useCallback(
    (file: File) => {
      requireSignedInThen(() => {
        setPendingUploadFile(file);
      });
    },
    [requireSignedInThen]
  );

  const handleUploadFileWithMeta = async (file: File, meta: UploadMetadataOptions) => {
    setBannerError('');
    const maxBytes = 250 * 1024 * 1024;
    if (file.size < 5) {
      setBannerError(
        lang === 'bn' ? 'পিডিএফ ফাইলটি খালি বা অবৈধ।' : 'Selected PDF file is empty or invalid.'
      );
      return;
    }
    if (file.size > maxBytes) {
      setBannerError(
        lang === 'bn'
          ? 'পিডিএফ ফাইল ২৫০ মেগাবাইটের বেশি হতে পারবে না।'
          : 'PDF file exceeds 250 MB limit.'
      );
      return;
    }

    const controller = new AbortController();
    uploadAbortRef.current = controller;
    setUploadState({ fileName: meta.title || file.name, progress: 0, finalizing: false });
    let activeUploadId: string | null = null;

    const initPayload = {
      fileName: file.name,
      fileSize: file.size,
      title: meta.title,
      category: meta.category,
      visibility: meta.visibility,
      education_board: meta.education_board,
      institution_type: meta.institution_type,
      polytechnic: meta.polytechnic,
      department: meta.department,
      semester: meta.semester,
      batch: meta.batch,
    };

    try {
      const initData = await apiFetchJson<{
        uploadId?: string;
        chunkSize?: number;
        error?: string;
      }>('/api/documents/upload/init', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify(initPayload),
      });

      if (!initData.uploadId) {
        throw new Error(
          initData.error || (lang === 'bn' ? 'আপলোড শুরু করা যায়নি।' : 'Could not start upload.')
        );
      }

      let uploadId = initData.uploadId;
      activeUploadId = uploadId;
      const chunkSize = Math.max(
        256 * 1024,
        Math.min(1024 * 1024, initData.chunkSize ?? 1024 * 1024)
      );

      let offset = 0;
      let sessionRestarted = false;
      while (offset < file.size) {
        const end = Math.min(file.size, offset + chunkSize);
        const slice = file.slice(offset, end);

        let chunkOk = false;
        let restartNeeded = false;
        let lastChunkError = '';
        for (let attempt = 0; attempt < 6; attempt++) {
          if (controller.signal.aborted) {
            throw new DOMException('Aborted', 'AbortError');
          }
          try {
            const chunkRes = await authFetch(`/api/documents/upload/${uploadId}/chunk`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/octet-stream',
                'x-chunk-offset': String(offset),
              },
              signal: controller.signal,
              body: slice,
            });

            const chunkParsed = await parseSafeJson<{
              ok?: boolean;
              receivedBytes?: number;
              error?: string;
            }>(chunkRes);
            if (chunkRes.ok && chunkParsed.isJson && chunkParsed.data?.ok) {
              chunkOk = true;
              break;
            }
            if (
              chunkRes.status === 409 &&
              typeof chunkParsed.data?.receivedBytes === 'number' &&
              chunkParsed.data.receivedBytes >= end
            ) {
              chunkOk = true;
              break;
            }
            if (!chunkParsed.isJson && [404, 502, 503, 504].includes(chunkRes.status)) {
              lastChunkError =
                lang === 'bn'
                  ? 'সার্ভার পুনরায় চালু হচ্ছে, অনুগ্রহ করে অপেক্ষা করুন...'
                  : 'Server is waking up, retrying upload...';
              await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
              continue;
            }
            if (chunkRes.status === 404 && chunkParsed.isJson && !sessionRestarted) {
              restartNeeded = true;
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
          await new Promise((r) => setTimeout(r, 450 * (attempt + 1)));
        }

        if (restartNeeded) {
          sessionRestarted = true;
          const reInit = await apiFetchJson<{ uploadId?: string; error?: string }>(
            '/api/documents/upload/init',
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              signal: controller.signal,
              body: JSON.stringify(initPayload),
            }
          );
          if (!reInit.uploadId) {
            throw new Error(reInit.error || 'Upload session could not be restarted.');
          }
          uploadId = reInit.uploadId;
          activeUploadId = uploadId;
          offset = 0;
          setUploadState((prev) => (prev ? { ...prev, progress: 0 } : prev));
          continue;
        }

        if (!chunkOk) {
          throw new Error(lastChunkError || 'Chunk upload failed.');
        }

        offset = end;
        const pct = Math.min(99, Math.round((offset / file.size) * 100));
        setUploadState((prev) => (prev ? { ...prev, progress: pct } : prev));
      }

      setUploadState((prev) => (prev ? { ...prev, progress: 100, finalizing: true } : prev));
      const completeData = await apiFetchJson<{ document?: PdfDocumentRecord; error?: string }>(
        `/api/documents/upload/${activeUploadId}/complete`,
        {
          method: 'POST',
          signal: controller.signal,
        }
      );

      if (!completeData.document) {
        throw new Error(
          completeData.error ||
            (lang === 'bn' ? 'পিডিএফ সম্পন্ন করা যায়নি।' : 'Upload completion failed.')
        );
      }

      activeUploadId = null;
      const uploadedDoc = completeData.document;
      setUploadState(null);
      revealUploadedDocumentInLibrary(uploadedDoc);
      await handleOpenDocument(uploadedDoc);
    } catch (err) {
      if (activeUploadId) {
        void authFetch(`/api/documents/upload/${activeUploadId}`, { method: 'DELETE' }).catch(
          () => {}
        );
      }
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        setBannerError(err instanceof Error ? err.message : 'Failed to upload PDF.');
      }
    } finally {
      uploadAbortRef.current = null;
      setUploadState(null);
    }
  };

  const handleImportUrl = async (url: string, title: string, meta: ImportUrlMetadata) => {
    const res = await authFetch('/api/documents/import-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url,
        title,
        visibility: meta.visibility,
        education_board: meta.education_board,
        institution_type: meta.institution_type,
        polytechnic: meta.polytechnic,
        department: meta.department,
        semester: meta.semester,
        batch: meta.batch,
      }),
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
      const res = await authFetch(`/api/documents/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      const parsed = await parseSafeJson<{ document?: PdfDocumentRecord; error?: string }>(res);
      if (!res.ok || !parsed.data?.document) {
        if (parsed.data?.error) setBannerError(parsed.data.error);
        return;
      }
      const updatedDoc = parsed.data.document;
      setDocuments((prev) => prev.map((d) => (d.id === id ? updatedDoc : d)));
      setActiveReaderData((prev) =>
        prev && prev.document.id === id ? { ...prev, document: updatedDoc } : prev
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

  const handleToggleVisibility = async (doc: PdfDocumentRecord) => {
    const nextVis = doc.visibility === 'public' ? 'private' : 'public';
    await handleUpdateDocument(doc.id, { visibility: nextVis });
  };

  const handleDeleteDocument = async (doc: PdfDocumentRecord) => {
    const res = await authFetch(`/api/documents/${doc.id}`, { method: 'DELETE' });
    if (res.ok) {
      setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
    } else {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (body.error) setBannerError(body.error);
    }
  };

  const handleSaveAcademicProfile = async (profile: AcademicProfile) => {
    if (!currentUser) return;
    const data = await apiFetchJson<{ user: UserProfile; error?: string }>('/api/auth/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(profile),
    });
    setCurrentUser(data.user);
  };

  const handleSignOut = () => {
    setAuthToken(null);
    setCurrentUser(null);
    setActiveReaderData(null);
    setActiveNav('library');
    setSelectedCategory('All');
    void refreshAuthStatus();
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
              requireSignedInThen(() => {
                setImageBookState({ open: true, files: imageFiles, initialMode: 'upload' });
              });
            } else {
              beginFileUploadPrompt(files[0]);
            }
          }
          e.currentTarget.value = '';
        }}
      />

      <TopBar
        lang={lang}
        activeNav={activeNav}
        isUploading={Boolean(uploadState)}
        user={currentUser}
        onSelectNav={handleSelectNav}
        onTriggerUpload={() =>
          requireSignedInThen(() => fileInputRef.current?.click())
        }
        onOpenAuth={() => setAuthModal({ open: true, defaultRole: 'user' })}
      />

      {bannerError && (
        <div className="mx-auto mt-4 max-w-[1440px] px-4 sm:px-6">
          <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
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
      ) : activeNav === 'author' && currentUser && (currentUser.role === 'author' || currentUser.role === 'admin') ? (
        <AuthorStudioView
          lang={lang}
          user={currentUser}
          onTriggerUpload={() => fileInputRef.current?.click()}
          onOpenCameraBook={() =>
            setImageBookState({ open: true, files: [], initialMode: 'camera' })
          }
          onOpenDocument={handleOpenDocument}
          onDeletedDocument={(id) => {
            setDocuments((prev) => prev.filter((d) => d.id !== id));
          }}
        />
      ) : activeNav === 'admin' && currentUser?.role === 'admin' ? (
        <AdminPanelView
          lang={lang}
          onOpenDocument={handleOpenDocument}
          onCatalogMutated={() => void fetchDocuments()}
        />
      ) : activeNav === 'account' && currentUser ? (
        <AccountPanel
          lang={lang}
          user={currentUser}
          onUpdated={(updated) => setCurrentUser(updated)}
          onSignOut={handleSignOut}
        />
      ) : (
        <LibraryView
          lang={lang}
          darkMode={darkMode}
          activeNav={activeNav}
          user={currentUser}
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
          onSelectNav={handleSelectNav}
          onToggleLang={() => setLang((l) => (l === 'en' ? 'bn' : 'en'))}
          onToggleDarkMode={() => setDarkMode((d) => !d)}
          onOpenAuth={() => setAuthModal({ open: true, defaultRole: 'user' })}
          onSaveAcademicProfile={handleSaveAcademicProfile}
          onOpenDocument={handleOpenDocument}
          onRenameDocument={async (doc, title) => {
            await handleUpdateDocument(doc.id, { title });
          }}
          onToggleStar={handleToggleStar}
          onToggleVisibility={handleToggleVisibility}
          onDeleteDocument={handleDeleteDocument}
          onUploadFile={beginFileUploadPrompt}
          onTriggerUpload={() =>
            requireSignedInThen(() => fileInputRef.current?.click())
          }
          onOpenImagesModal={(files, mode = 'upload') =>
            requireSignedInThen(() =>
              setImageBookState({ open: true, files: files ?? [], initialMode: mode })
            )
          }
          onOpenImportUrl={() =>
            requireSignedInThen(() => setImportModalOpen(true))
          }
        />
      )}

      {authModal.open && (
        <AuthModal
          lang={lang}
          adminSetupRequired={adminSetupRequired}
          defaultRole={authModal.defaultRole}
          reasonMessage={authModal.reasonMessage}
          onClose={() => {
            afterLoginActionRef.current = null;
            setAuthModal((prev) => ({ ...prev, open: false, reasonMessage: undefined }));
          }}
          onAuthenticated={(user) => {
            setCurrentUser(user);
            if (user.role === 'admin') setAdminSetupRequired(false);
            const queued = afterLoginActionRef.current;
            afterLoginActionRef.current = null;
            if (queued) {
              queued();
            } else if (user.role === 'author') {
              setActiveNav('author');
            } else if (user.role === 'admin') {
              setActiveNav('admin');
            }
          }}
        />
      )}

      {pendingUploadFile && currentUser && (
        <PdfUploadDetailsModal
          lang={lang}
          fileName={pendingUploadFile.name}
          user={currentUser}
          onCancel={() => setPendingUploadFile(null)}
          onConfirm={(meta) => {
            const file = pendingUploadFile;
            setPendingUploadFile(null);
            void handleUploadFileWithMeta(file, meta);
          }}
        />
      )}

      {imageBookState.open && (
        <ImageBookModal
          lang={lang}
          user={currentUser}
          initialFiles={imageBookState.files}
          initialMode={imageBookState.initialMode}
          onClose={() => setImageBookState({ open: false, files: [], initialMode: 'upload' })}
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
          user={currentUser}
          onClose={() => setImportModalOpen(false)}
          onImport={handleImportUrl}
        />
      )}
    </div>
  );
}
