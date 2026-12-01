import { LogIn, Upload } from 'lucide-react';
import { COPY } from '../i18n';
import type { LangCode, NavSection, UserProfile } from '../types';

interface TopBarProps {
  lang: LangCode;
  activeNav: NavSection;
  isUploading: boolean;
  user: UserProfile | null;
  onSelectNav: (nav: NavSection) => void;
  onTriggerUpload: () => void;
  onOpenAuth: () => void;
}

export function TopBar({
  lang,
  activeNav,
  isUploading,
  user,
  onSelectNav,
  onTriggerUpload,
  onOpenAuth,
}: TopBarProps) {
  const t = COPY[lang];

  const navLinkClass = (active: boolean) =>
    `whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer ${
      active
        ? 'text-[#234E3E] underline decoration-2 underline-offset-8 dark:text-[#6EE7B7]'
        : 'text-[#6E675F] hover:text-[#1E1B18] dark:text-[#A8A095] dark:hover:text-[#EFECE6]'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-[#E5DFD3] bg-[#FCFBF8]/95 backdrop-blur-sm dark:border-[#2E2A24] dark:bg-[#1C1A17]/95">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={() => onSelectNav('library')}
          className="font-reader-serif text-xl font-semibold tracking-tight text-[#1E1B18] transition-colors hover:text-[#234E3E] dark:text-[#EFECE6] dark:hover:text-[#6EE7B7] whitespace-nowrap shrink-0 cursor-pointer"
        >
          {t.brand}
        </button>

        {/* Zone 2: Concise single-line navigation */}
        <nav className="hidden md:flex items-center gap-5 text-sm font-medium">
          <button
            type="button"
            onClick={() => onSelectNav('library')}
            className={navLinkClass(activeNav === 'library')}
          >
            {t.navLibrary}
          </button>
          <button
            type="button"
            onClick={() => onSelectNav('bookmarked')}
            className={navLinkClass(activeNav === 'bookmarked')}
          >
            {t.navBookmarked}
          </button>
          <button
            type="button"
            onClick={() => onSelectNav('catalog')}
            className={navLinkClass(activeNav === 'catalog')}
          >
            {t.navCatalog}
          </button>
          {user?.role === 'author' && (
            <button
              type="button"
              onClick={() => onSelectNav('author')}
              className={navLinkClass(activeNav === 'author')}
            >
              {t.navAuthor}
            </button>
          )}
          {user?.role === 'admin' && (
            <button
              type="button"
              onClick={() => onSelectNav('admin')}
              className={navLinkClass(activeNav === 'admin')}
            >
              {t.navAdmin}
            </button>
          )}
          {user && (
            <button
              type="button"
              onClick={() => onSelectNav('account')}
              className={navLinkClass(activeNav === 'account')}
            >
              {t.navAccount}
            </button>
          )}
        </nav>

        {/* Zone 3: Single primary CTA */}
        <div className="shrink-0">
          {user ? (
            <button
              type="button"
              disabled={isUploading}
              onClick={onTriggerUpload}
              className="inline-flex items-center gap-2 rounded-lg bg-[#234E3E] px-4 py-2 text-xs font-semibold text-[#FCFBF8] transition-colors hover:bg-[#1B3D30] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.uploadPdf}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-2 rounded-lg bg-[#234E3E] px-4 py-2 text-xs font-semibold text-[#FCFBF8] transition-colors hover:bg-[#1B3D30] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.signInCta}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
