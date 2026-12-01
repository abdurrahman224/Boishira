import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Camera,
  Check,
  Globe,
  ImagePlus,
  Loader2,
  Lock,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  BATCH_OPTIONS,
  DEPARTMENT_OPTIONS,
  EDUCATION_BOARDS,
  INSTITUTION_TYPES,
  getSemestersForInstitutionType,
} from '../constants/academics';
import { COPY } from '../i18n';
import { apiFetchJson, authFetch } from '../utils/api';
import { SearchableInstitutionSelect } from './SearchableInstitutionSelect';
import type { DocumentVisibility, LangCode, PdfDocumentRecord, UserProfile } from '../types';

interface ImageBookModalProps {
  lang: LangCode;
  user: UserProfile | null;
  initialFiles?: File[];
  initialMode?: 'upload' | 'camera';
  onClose: () => void;
  onCreated: (doc: PdfDocumentRecord) => Promise<void>;
}

interface ImagePageItem {
  id: string;
  file: File;
  previewUrl: string;
  name: string;
}

function isImageFile(f: File): boolean {
  return f.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|avif)$/i.test(f.name);
}

async function prepareImageForUpload(file: File): Promise<{
  blob: Blob;
  mime: 'image/jpeg' | 'image/png';
  dataUrl: string;
}> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Unable to read image "${file.name}".`));
      el.src = objectUrl;
    });

    const maxDim = 2200;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const width = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
    const height = Math.max(1, Math.round((img.naturalHeight || 1) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is unavailable.');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const preferPng = file.type === 'image/png' && file.size <= 1_400_000 && scale === 1;
    const mime: 'image/jpeg' | 'image/png' = preferPng ? 'image/png' : 'image/jpeg';
    let quality = 0.9;
    let dataUrl = canvas.toDataURL(mime, quality);

    while (dataUrl.length > 2_400_000 && quality > 0.55) {
      quality -= 0.1;
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }

    const res = await fetch(dataUrl);
    const blob = await res.blob();
    return { blob, mime: dataUrl.startsWith('data:image/png') ? 'image/png' : 'image/jpeg', dataUrl };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function ImageBookModal({
  lang,
  user,
  initialFiles,
  initialMode = 'upload',
  onClose,
  onCreated,
}: ImageBookModalProps) {
  const t = COPY[lang];
  const inputRef = useRef<HTMLInputElement | null>(null);
  const deviceCameraRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const itemsRef = useRef<ImagePageItem[]>([]);

  const [items, setItems] = useState<ImagePageItem[]>(() => {
    const initial = (initialFiles ?? []).filter(isImageFile);
    return initial.slice(0, 80).map((file) => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      file,
      previewUrl: URL.createObjectURL(file),
      name: file.name,
    }));
  });

  const [bookTitle, setBookTitle] = useState(() => {
    const first = initialFiles?.find(isImageFile);
    if (first) {
      const cleaned = first.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      if (cleaned) return cleaned;
    }
    return lang === 'bn' ? 'আমার ছবির বই' : 'Photo Book';
  });

  const isAuthor = user?.role === 'author';
  const [visibility, setVisibility] = useState<DocumentVisibility>(
    user?.role === 'author' || user?.role === 'admin' ? 'public' : 'private'
  );
  const [educationBoard, setEducationBoard] = useState(user?.education_board || '');
  const [institutionType, setInstitutionType] = useState(user?.institution_type || '');
  const [polytechnic, setPolytechnic] = useState(user?.polytechnic || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [semester, setSemester] = useState(user?.semester || '');
  const [batch, setBatch] = useState(user?.batch || '');
  const availableSemesters = getSemestersForInstitutionType(institutionType);

  const [cameraOpen, setCameraOpen] = useState(initialMode === 'camera');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [shutterFlash, setShutterFlash] = useState(false);

  const [autoExtractOcr, setAutoExtractOcr] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraReady(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCameraStream();
      for (const item of itemsRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, [stopCameraStream]);

  useEffect(() => {
    if (!cameraOpen || submitting) {
      stopCameraStream();
      return;
    }

    let cancelled = false;
    setCameraError('');
    setCameraReady(false);

    const startCamera = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError(t.cameraPermissionHint);
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((tr) => tr.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
          if (!cancelled) setCameraReady(true);
        }
      } catch {
        if (!cancelled) {
          setCameraError(t.cameraPermissionHint);
        }
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      stopCameraStream();
    };
  }, [cameraOpen, facingMode, submitting, stopCameraStream, t.cameraPermissionHint]);

  const addFiles = (files: FileList | File[]) => {
    const valid = Array.from(files).filter(isImageFile);
    if (valid.length === 0) return;

    setItems((prev) => {
      const remainingSlots = Math.max(0, 80 - prev.length);
      const toAdd = valid.slice(0, remainingSlots).map((file) => ({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl: URL.createObjectURL(file),
        name: file.name,
      }));
      return [...prev, ...toAdd];
    });
  };

  const captureFromLiveCamera = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight || items.length >= 80) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    setShutterFlash(true);
    window.setTimeout(() => setShutterFlash(false), 180);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const pageNum = itemsRef.current.length + 1;
        const file = new File([blob], `camera-page-${pageNum}.jpg`, { type: 'image/jpeg' });
        addFiles([file]);
      },
      'image/jpeg',
      0.92
    );
  };

  const removeItem = (id: string) => {
    setItems((prev) => {
      const found = prev.find((x) => x.id === id);
      if (found) URL.revokeObjectURL(found.previewUrl);
      return prev.filter((x) => x.id !== id);
    });
  };

  const moveItem = (index: number, delta: -1 | 1) => {
    setItems((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = bookTitle.trim();
    if (!trimmedTitle) {
      setError(lang === 'bn' ? 'অনুগ্রহ করে বইয়ের নাম দিন।' : 'Please enter a book name.');
      return;
    }
    if (items.length === 0) {
      setError(lang === 'bn' ? 'অন্তত একটি ছবি যোগ করুন।' : 'Please add at least one image.');
      return;
    }

    stopCameraStream();
    setCameraOpen(false);
    setError('');
    setSubmitting(true);
    let sessionId: string | null = null;

    try {
      setStatusText(t.creatingBook);
      const initData = await apiFetchJson<{ sessionId?: string; error?: string }>(
        '/api/documents/images/init',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: trimmedTitle,
            pageCount: items.length,
            visibility: isAuthor ? 'public' : visibility,
            education_board: educationBoard,
            institution_type: institutionType,
            polytechnic,
            department,
            semester,
            batch,
          }),
        }
      );
      if (!initData.sessionId) {
        throw new Error(initData.error || 'Could not initialize image document.');
      }
      sessionId = initData.sessionId;

      const preparedDataUrls: string[] = [];
      for (let i = 0; i < items.length; i++) {
        setStatusText(
          lang === 'bn'
            ? `ছবি আপলোড হচ্ছে (${i + 1}/${items.length})...`
            : `Uploading page ${i + 1} of ${items.length}...`
        );
        const prepared = await prepareImageForUpload(items[i].file);
        preparedDataUrls.push(prepared.dataUrl);

        const pageData = await apiFetchJson<{ ok?: boolean; error?: string }>(
          `/api/documents/images/${sessionId}/page?index=${i}`,
          {
            method: 'POST',
            headers: { 'Content-Type': prepared.mime },
            body: prepared.blob,
          }
        );
        if (!pageData.ok) {
          throw new Error(pageData.error || `Failed to upload image ${i + 1}.`);
        }
      }

      setStatusText(t.creatingBook);
      const completeData = await apiFetchJson<{
        document?: PdfDocumentRecord;
        error?: string;
      }>(`/api/documents/images/${sessionId}/complete`, {
        method: 'POST',
      });
      if (!completeData.document) {
        throw new Error(completeData.error || 'Failed to build document.');
      }

      sessionId = null;
      const createdDoc = completeData.document;

      if (autoExtractOcr) {
        for (let i = 0; i < preparedDataUrls.length; i++) {
          setStatusText(
            lang === 'bn'
              ? `ছবি থেকে টেক্সট বের করা হচ্ছে (${i + 1}/${preparedDataUrls.length})...`
              : `Extracting text (${i + 1}/${preparedDataUrls.length})...`
          );
          try {
            await authFetch('/api/ai/ocr-page', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                documentId: createdDoc.id,
                pageNumber: i + 1,
                imageDataUrl: preparedDataUrls[i],
              }),
            });
          } catch {
            // Non-blocking: user can still view pages or extract text later
          }
        }
      }

      await onCreated(createdDoc);
      onClose();
    } catch (err) {
      if (sessionId) {
        void authFetch(`/api/documents/images/${sessionId}`, { method: 'DELETE' }).catch(() => {});
      }
      setError(err instanceof Error ? err.message : 'Failed to create document.');
    } finally {
      setSubmitting(false);
      setStatusText('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[#E5DFD3] bg-[#FCFBF8] shadow-2xl dark:border-[#2E2A24] dark:bg-[#1C1A17]"
      >
        <div className="flex items-center justify-between border-b border-[#E5DFD3] px-5 py-3.5 dark:border-[#2E2A24]">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-[#234E3E] dark:text-[#6EE7B7]" />
            <h2 className="font-reader-serif text-base font-semibold text-[#1E1B18] dark:text-[#EFECE6]">
              {t.createBookTitle}
            </h2>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label={t.close}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6E675F] hover:bg-[#EFECE4] disabled:opacity-40 dark:text-[#A8A095] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {error}
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#1E1B18] dark:text-[#EFECE6]">
                {t.bookNameLabel}
              </label>
              <input
                type="text"
                required
                disabled={submitting}
                value={bookTitle}
                onChange={(e) => setBookTitle(e.target.value)}
                placeholder={t.bookNamePlaceholder}
                className="font-reader-serif h-10 w-full rounded-lg border border-[#E5DFD3] bg-white px-3 text-sm font-medium text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
              />
            </div>

            {/* Live Direct Camera Capture Viewfinder */}
            {cameraOpen && (
              <div className="overflow-hidden rounded-xl border border-[#234E3E]/40 bg-[#12110E] text-white">
                <div className="relative aspect-[4/3] w-full bg-black sm:aspect-video">
                  {cameraError ? (
                    <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
                      <Camera className="h-8 w-8 text-amber-300" />
                      <p className="max-w-sm text-xs leading-relaxed text-neutral-200">
                        {cameraError}
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => deviceCameraRef.current?.click()}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#234E3E] px-4 text-xs font-semibold text-white hover:bg-[#1B3D30] cursor-pointer"
                        >
                          <Camera className="h-3.5 w-3.5" />
                          <span>{t.deviceCameraFallback}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => inputRef.current?.click()}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-4 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
                        >
                          <ImagePlus className="h-3.5 w-3.5" />
                          <span>{t.addImages}</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="h-full w-full object-cover"
                      />
                      {shutterFlash && (
                        <div className="pointer-events-none absolute inset-0 bg-white/70 transition-opacity" />
                      )}
                      {!cameraReady && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                          <Loader2 className="h-6 w-6 animate-spin text-white" />
                        </div>
                      )}
                    </>
                  )}

                  <div className="absolute top-2.5 right-2.5 left-2.5 flex items-center justify-between gap-2">
                    <span className="rounded-md bg-black/65 px-2.5 py-1 font-mono-tabular text-[11px] font-medium text-white backdrop-blur-xs">
                      {items.length} {t.capturedCountSuffix}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {!cameraError && (
                        <button
                          type="button"
                          onClick={() =>
                            setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))
                          }
                          className="inline-flex h-7 items-center gap-1 rounded-md bg-black/65 px-2.5 text-[11px] font-medium text-white hover:bg-black/80 cursor-pointer"
                        >
                          <RefreshCw className="h-3 w-3" />
                          <span>{t.switchCamera}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setCameraOpen(false)}
                        className="inline-flex h-7 items-center gap-1 rounded-md bg-black/65 px-2.5 text-[11px] font-medium text-white hover:bg-black/80 cursor-pointer"
                      >
                        <Check className="h-3 w-3" />
                        <span>{t.closeCamera}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {!cameraError && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#1B1915] px-4 py-2.5">
                    <button
                      type="button"
                      onClick={() => deviceCameraRef.current?.click()}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/20 px-3 text-[11px] font-medium text-neutral-200 hover:bg-white/10 cursor-pointer"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      <span>{t.deviceCameraFallback}</span>
                    </button>

                    <button
                      type="button"
                      disabled={!cameraReady || items.length >= 80}
                      onClick={captureFromLiveCamera}
                      className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#234E3E] px-5 text-xs font-semibold text-white shadow-sm hover:bg-[#1B3D30] disabled:opacity-50 cursor-pointer"
                    >
                      <Camera className="h-4 w-4" />
                      <span>{t.capturePhoto}</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-[#6E675F] dark:text-[#A8A095]">{t.pageOrderHint}</p>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={inputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files) addFiles(e.target.files);
                    e.currentTarget.value = '';
                  }}
                />
                <input
                  ref={deviceCameraRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files) addFiles(e.target.files);
                    e.currentTarget.value = '';
                  }}
                />
                {!cameraOpen && (
                  <button
                    type="button"
                    disabled={submitting || items.length >= 80}
                    onClick={() => setCameraOpen(true)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#234E3E] px-3 text-xs font-semibold text-[#FCFBF8] hover:bg-[#1B3D30] disabled:opacity-50 cursor-pointer"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    <span>{t.openCamera}</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={submitting || items.length >= 80}
                  onClick={() => inputRef.current?.click()}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#234E3E] bg-[#EEF4F0] px-3 text-xs font-semibold text-[#234E3E] hover:bg-[#DDEAE2] disabled:opacity-50 dark:border-[#3D7A62] dark:bg-[#1E2E26] dark:text-[#6EE7B7] cursor-pointer"
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  <span>{t.addImages}</span>
                </button>
              </div>
            </div>

            {items.length === 0 ? (
              !cameraOpen && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setCameraOpen(true)}
                    className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#234E3E]/45 bg-[#EEF4F0]/70 px-6 py-9 text-center transition-colors hover:border-[#234E3E] dark:border-[#3D7A62]/60 dark:bg-[#1E2E26]/60 cursor-pointer"
                  >
                    <Camera className="h-7 w-7 text-[#234E3E] dark:text-[#6EE7B7]" />
                    <span className="mt-2 text-xs font-semibold text-[#234E3E] dark:text-[#6EE7B7]">
                      {t.openCamera}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#C8BFA8] bg-[#F6F3EC] px-6 py-9 text-center transition-colors hover:border-[#234E3E] dark:border-[#3A342C] dark:bg-[#151310] cursor-pointer"
                  >
                    <ImagePlus className="h-7 w-7 text-[#6E675F] dark:text-[#A8A095]" />
                    <span className="mt-2 text-xs font-medium text-[#1E1B18] dark:text-[#EFECE6]">
                      {t.addImages}
                    </span>
                  </button>
                </div>
              )
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {items.map((item, idx) => (
                  <div
                    key={item.id}
                    className="group relative flex flex-col overflow-hidden rounded-lg border border-[#E5DFD3] bg-white dark:border-[#2E2A24] dark:bg-[#151310]"
                  >
                    <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#EFECE4] dark:bg-[#23201B]">
                      <img
                        src={item.previewUrl}
                        alt={`${t.pageWord} ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute top-1.5 left-1.5 rounded bg-[#1E1B18]/80 px-2 py-0.5 font-mono-tabular text-[11px] font-semibold text-white">
                        {t.pageWord} {idx + 1}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-1 px-2 py-1.5">
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          disabled={submitting || idx === 0}
                          onClick={() => moveItem(idx, -1)}
                          aria-label="Move up"
                          className="rounded p-1 text-[#6E675F] hover:bg-[#EFECE4] disabled:opacity-30 dark:text-[#A8A095] cursor-pointer"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={submitting || idx === items.length - 1}
                          onClick={() => moveItem(idx, 1)}
                          aria-label="Move down"
                          className="rounded p-1 text-[#6E675F] hover:bg-[#EFECE4] disabled:opacity-30 dark:text-[#A8A095] cursor-pointer"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => removeItem(item.id)}
                        aria-label="Remove image"
                        className="rounded p-1 text-[#6E675F] hover:text-red-700 disabled:opacity-30 dark:text-[#A8A095] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {isAuthor ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
                {t.authorPendingNotice}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setVisibility('private')}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                    visibility === 'private'
                      ? 'border-[#234E3E] bg-[#EEF4F0] font-semibold text-[#234E3E] dark:border-[#6EE7B7] dark:bg-[#1E2E26] dark:text-[#6EE7B7]'
                      : 'border-[#E5DFD3] bg-white text-[#6E675F] dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#A8A095]'
                  }`}
                >
                  <Lock className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{t.visibilityPrivate}</span>
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setVisibility('public')}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                    visibility === 'public'
                      ? 'border-[#234E3E] bg-[#EEF4F0] font-semibold text-[#234E3E] dark:border-[#6EE7B7] dark:bg-[#1E2E26] dark:text-[#6EE7B7]'
                      : 'border-[#E5DFD3] bg-white text-[#6E675F] dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#A8A095]'
                  }`}
                >
                  <Globe className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{t.visibilityPublic}</span>
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <select
                disabled={submitting}
                value={educationBoard}
                onChange={(e) => setEducationBoard(e.target.value)}
                aria-label={t.educationBoardLabel}
                className="h-9 w-full rounded-lg border border-[#E5DFD3] bg-white px-2.5 text-xs text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
              >
                <option value="">{t.educationBoardLabel}: {t.anyOption}</option>
                {EDUCATION_BOARDS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {lang === 'bn' ? b.nameBn : b.nameEn}
                  </option>
                ))}
              </select>
              <select
                disabled={submitting}
                value={institutionType}
                onChange={(e) => {
                  const nextType = e.target.value;
                  setInstitutionType(nextType);
                  const allowed = getSemestersForInstitutionType(nextType);
                  if (semester && !allowed.includes(semester)) {
                    setSemester('');
                  }
                }}
                aria-label={t.institutionTypeLabel}
                className="h-9 w-full rounded-lg border border-[#E5DFD3] bg-white px-2.5 text-xs text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
              >
                <option value="">{t.institutionTypeLabel}: {t.anyOption}</option>
                {INSTITUTION_TYPES.map((it) => (
                  <option key={it.id} value={it.id}>
                    {lang === 'bn' ? it.nameBn : it.nameEn}
                  </option>
                ))}
              </select>
              <div className="sm:col-span-2">
                <SearchableInstitutionSelect
                  lang={lang}
                  compact
                  disabled={submitting}
                  value={polytechnic}
                  boardId={educationBoard}
                  typeId={institutionType}
                  onChange={(instName, entry) => {
                    setPolytechnic(instName);
                    if (entry) {
                      if (!educationBoard) setEducationBoard(entry.boardId);
                      if (!institutionType) setInstitutionType(entry.type);
                    }
                  }}
                />
              </div>
              <select
                disabled={submitting}
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                aria-label={t.departmentLabel}
                className="h-9 w-full rounded-lg border border-[#E5DFD3] bg-white px-2.5 text-xs text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
              >
                <option value="">{t.departmentLabel}: {t.anyOption}</option>
                {DEPARTMENT_OPTIONS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <select
                disabled={submitting}
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                aria-label={t.semesterLabel}
                className="h-9 w-full rounded-lg border border-[#E5DFD3] bg-white px-2.5 text-xs text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
              >
                <option value="">{t.semesterLabel}: {t.anyOption}</option>
                {availableSemesters.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <select
                disabled={submitting}
                value={batch}
                onChange={(e) => setBatch(e.target.value)}
                aria-label={t.batchLabel}
                className="h-9 w-full rounded-lg border border-[#E5DFD3] bg-white px-2.5 text-xs text-[#1E1B18] focus:border-[#234E3E] focus:outline-none sm:col-span-2 dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
              >
                <option value="">{t.batchLabel}: {t.anyOption}</option>
                {BATCH_OPTIONS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[#E5DFD3] bg-[#F6F3EC] px-3 py-2.5 text-xs text-[#1E1B18] dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]">
              <input
                type="checkbox"
                disabled={submitting}
                checked={autoExtractOcr}
                onChange={(e) => setAutoExtractOcr(e.target.checked)}
                className="h-4 w-4 accent-[#234E3E]"
              />
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#234E3E] dark:text-[#6EE7B7]" />
              <span className="font-medium">{t.autoExtractOcr}</span>
            </label>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-[#E5DFD3] px-5 py-3.5 dark:border-[#2E2A24]">
            <span className="truncate text-xs font-medium text-[#6E675F] dark:text-[#A8A095]">
              {statusText || `${items.length} ${t.pagesLabel}`}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={onClose}
                className="h-9 rounded-lg border border-[#E5DFD3] px-4 text-xs font-medium text-[#1E1B18] hover:bg-[#EFECE4] disabled:opacity-50 dark:border-[#2E2A24] dark:text-[#EFECE6] cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                disabled={submitting || items.length === 0}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#234E3E] px-4 text-xs font-semibold text-[#FCFBF8] hover:bg-[#1B3D30] disabled:opacity-50 cursor-pointer"
              >
                {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{submitting ? t.creatingBook : t.createDocumentBtn}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
