import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { COPY } from '../i18n';
import type { BookmarkColor, BookmarkRecord, LangCode } from '../types';

interface BookmarkModalProps {
  lang: LangCode;
  pageNumber: number;
  initialBookmark?: BookmarkRecord | null;
  onClose: () => void;
  onSave: (payload: { label: string; note: string; color: BookmarkColor }) => Promise<void>;
}

const COLOR_OPTIONS: Array<{ value: BookmarkColor; dotClass: string; label: string }> = [
  { value: 'emerald', dotClass: 'bg-[#234E3E]', label: 'Forest' },
  { value: 'amber', dotClass: 'bg-[#B45309]', label: 'Amber' },
  { value: 'indigo', dotClass: 'bg-[#243B53]', label: 'Navy' },
  { value: 'rose', dotClass: 'bg-[#6E2C36]', label: 'Oxblood' },
];

export function BookmarkModal({
  lang,
  pageNumber,
  initialBookmark,
  onClose,
  onSave,
}: BookmarkModalProps) {
  const t = COPY[lang];
  const [label, setLabel] = useState(
    initialBookmark?.label ?? `${t.pageWord} ${pageNumber}`
  );
  const [note, setNote] = useState(initialBookmark?.note ?? '');
  const [color, setColor] = useState<BookmarkColor>(initialBookmark?.color ?? 'amber');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim()) return;
    setSubmitting(true);
    try {
      await onSave({ label: label.trim(), note: note.trim(), color });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1B18]/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-xl border border-[#E5DFD3] bg-[#FCFBF8] p-6 shadow-xl dark:border-[#2E2A24] dark:bg-[#1C1A17]">
        <div className="flex items-center justify-between border-b border-[#E5DFD3] pb-3 dark:border-[#2E2A24]">
          <h2 className="text-sm font-semibold text-[#1E1B18] dark:text-[#EFECE6]">
            {initialBookmark ? t.editBookmarkTitle : t.addBookmarkTitle} ·{' '}
            <span className="font-mono-tabular text-[#234E3E] dark:text-[#6EE7B7]">
              {t.pageWord} {pageNumber}
            </span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="rounded-lg p-1 text-[#6E675F] hover:bg-[#EFECE4] dark:text-[#A8A095] dark:hover:bg-[#2A2620] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#1E1B18] dark:text-[#EFECE6]">
              {t.bookmarkLabel}
            </label>
            <input
              type="text"
              required
              maxLength={140}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              autoFocus
              className="w-full rounded-lg border border-[#E5DFD3] bg-white px-3 py-2 text-sm text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#1E1B18] dark:text-[#EFECE6]">
              {t.bookmarkNote}
            </label>
            <textarea
              rows={2}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-lg border border-[#E5DFD3] bg-white px-3 py-2 text-sm text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {COLOR_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setColor(opt.value)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  color === opt.value
                    ? 'border-[#234E3E] bg-[#EEF4F0] text-[#234E3E] dark:border-[#3D7A62] dark:bg-[#1E2E26] dark:text-[#6EE7B7]'
                    : 'border-[#E5DFD3] bg-white text-[#6E675F] dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#A8A095]'
                }`}
              >
                <span className={`h-2.5 w-2.5 rounded-full ${opt.dotClass}`} />
                <span>{opt.label}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#E5DFD3] px-4 py-2 text-xs font-medium text-[#6E675F] hover:bg-[#EFECE4] dark:border-[#2E2A24] dark:text-[#A8A095] cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting || !label.trim()}
              className="rounded-lg bg-[#234E3E] px-4 py-2 text-xs font-semibold text-[#FCFBF8] hover:bg-[#1B3D30] disabled:opacity-60 cursor-pointer"
            >
              {t.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
