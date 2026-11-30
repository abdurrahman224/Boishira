import { useEffect, useState } from 'react';
import { Link2, X } from 'lucide-react';
import { COPY } from '../i18n';
import type { LangCode } from '../types';

interface ImportUrlModalProps {
  lang: LangCode;
  onClose: () => void;
  onImport: (url: string, title: string) => Promise<void>;
}

export function ImportUrlModal({ lang, onClose, onImport }: ImportUrlModalProps) {
  const t = COPY[lang];
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await onImport(url.trim(), title.trim());
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setLoading(false);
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
          <div className="flex items-center gap-2">
            <Link2 className="h-4 w-4 text-[#234E3E] dark:text-[#6EE7B7]" />
            <h2 className="text-sm font-semibold text-[#1E1B18] dark:text-[#EFECE6]">
              {t.importUrlTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="rounded-lg p-1 text-[#6E675F] hover:bg-[#EFECE4] dark:text-[#A8A095] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <input
            type="url"
            required
            placeholder={t.importUrlPlaceholder}
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            autoFocus
            className="w-full rounded-lg border border-[#E5DFD3] bg-white px-3 py-2 text-sm text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
          />

          <input
            type="text"
            maxLength={180}
            placeholder="Title (optional)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-lg border border-[#E5DFD3] bg-white px-3 py-2 text-sm text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
          />

          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#E5DFD3] px-4 py-2 text-xs font-medium text-[#6E675F] hover:bg-[#EFECE4] dark:border-[#2E2A24] dark:text-[#A8A095] cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={loading || !url.trim()}
              className="rounded-lg bg-[#234E3E] px-4 py-2 text-xs font-semibold text-[#FCFBF8] hover:bg-[#1B3D30] disabled:opacity-60 cursor-pointer"
            >
              {loading ? '...' : t.importUrlButton}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
