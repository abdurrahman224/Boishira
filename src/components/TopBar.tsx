import { Upload } from 'lucide-react';
import { COPY } from '../i18n';
import type { LangCode, NavSection } from '../types';

interface TopBarProps {
  lang: LangCode;
  activeNav: NavSection;
  isUploading: boolean;
  uploadProgress: number | null;
  onSelectNav: (nav: NavSection) => void;
  onOpenSourceModal: () => void;
  onTriggerUpload: () => void;
}

export function TopBar({
  lang,
  activeNav,
  isUploading,
  uploadProgress,
  onSelectNav,
  onOpenSourceModal,
  onTriggerUpload,
}: TopBarProps) {
  const t = COPY[lang];

  return (
    <header className="sticky top-0 z-30 border-b border-[#E5DFD3] bg-[#FCFBF8]/95 backdrop-blur-sm dark:border-[#2E2A24] dark:bg-[#1C1A17]/95">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-6">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => onSelectNav('library')}
          className="font-reader-serif text-xl font-semibold tracking-tight text-[#1E1B18] transition-colors hover:text-[#234E3E] dark:text-[#EFECE6] dark:hover:text-[#6EE7B7] whitespace-nowrap shrink-0 cursor-pointer"
        >
          {t.brand}
        </button>

        {/* Zone 2: 4 clean single-line text links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          <button
            type="button"
            onClick={() => onSelectNav('library')}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer ${
              activeNav === 'library'
                ? 'text-[#234E3E] underline decoration-2 underline-offset-8 dark:text-[#6EE7B7]'
                : 'text-[#6E675F] hover:text-[#1E1B18] dark:text-[#A8A095] dark:hover:text-[#EFECE6]'
            }`}
          >
            {t.navLibrary}
          </button>
          <button
            type="button"
            onClick={() => onSelectNav('bookmarked')}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer ${
              activeNav === 'bookmarked'
                ? 'text-[#234E3E] underline decoration-2 underline-offset-8 dark:text-[#6EE7B7]'
                : 'text-[#6E675F] hover:text-[#1E1B18] dark:text-[#A8A095] dark:hover:text-[#EFECE6]'
            }`}
          >
            {t.navBookmarked}
          </button>
          <button
            type="button"
            onClick={() => onSelectNav('catalog')}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer ${
              activeNav === 'catalog'
                ? 'text-[#234E3E] underline decoration-2 underline-offset-8 dark:text-[#6EE7B7]'
                : 'text-[#6E675F] hover:text-[#1E1B18] dark:text-[#A8A095] dark:hover:text-[#EFECE6]'
            }`}
          >
            {t.navCatalog}
          </button>
          <button
            type="button"
            onClick={onOpenSourceModal}
            className="whitespace-nowrap shrink-0 py-1 text-[#6E675F] transition-colors hover:text-[#1E1B18] dark:text-[#A8A095] dark:hover:text-[#EFECE6] cursor-pointer"
          >
            {t.navOpenSource}
          </button>
        </nav>

        {/* Zone 3: 1 primary CTA */}
        <div className="shrink-0">
          <button
            type="button"
            disabled={isUploading}
            onClick={onTriggerUpload}
            className="inline-flex items-center gap-2 rounded-lg bg-[#234E3E] px-4 py-2 text-xs font-semibold text-[#FCFBF8] transition-colors hover:bg-[#1B3D30] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {isUploading
                ? uploadProgress !== null
                  ? `${t.uploading} ${uploadProgress}%`
                  : t.uploading
                : t.uploadPdf}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
