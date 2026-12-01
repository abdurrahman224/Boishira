import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Plus, Search, X } from 'lucide-react';
import {
  ALL_INSTITUTIONS,
  formatBoardName,
  formatInstitutionTypeName,
  type InstitutionEntry,
} from '../constants/academics';
import { COPY } from '../i18n';
import type { LangCode } from '../types';

interface SearchableInstitutionSelectProps {
  lang: LangCode;
  value: string;
  boardId?: string;
  typeId?: string;
  disabled?: boolean;
  compact?: boolean;
  ariaLabel?: string;
  onChange: (institutionName: string, entry?: InstitutionEntry) => void;
}

export function SearchableInstitutionSelect({
  lang,
  value,
  boardId = '',
  typeId = '',
  disabled = false,
  compact = false,
  ariaLabel,
  onChange,
}: SearchableInstitutionSelectProps) {
  const t = COPY[lang];
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 20);
    } else {
      setQuery('');
    }
  }, [open]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();

    const scoped = ALL_INSTITUTIONS.filter((item) => {
      if (boardId && item.boardId !== boardId) return false;
      if (typeId && item.type !== typeId) return false;
      return true;
    });

    if (!q) {
      return scoped.slice(0, 80);
    }

    const scopedHits = scoped.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        (item.location && item.location.toLowerCase().includes(q))
    );

    if (scopedHits.length > 0) {
      return scopedHits.slice(0, 60);
    }

    // Fallback to global institution search if scoped board/type had no matches for query
    return ALL_INSTITUTIONS.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        (item.location && item.location.toLowerCase().includes(q))
    ).slice(0, 40);
  }, [query, boardId, typeId]);

  const trimmedQuery = query.trim();
  const hasExactMatch = useMemo(
    () =>
      Boolean(trimmedQuery) &&
      ALL_INSTITUTIONS.some((i) => i.name.toLowerCase() === trimmedQuery.toLowerCase()),
    [trimmedQuery]
  );

  const heightClass = compact ? 'h-9' : 'h-10';

  return (
    <div ref={containerRef} className="relative w-full">
      <div
        role="combobox"
        aria-expanded={open}
        aria-label={ariaLabel || t.polytechnicLabel}
        className={`flex ${heightClass} w-full items-center justify-between gap-1.5 rounded-lg border border-[#E5DFD3] bg-white px-2.5 text-xs text-[#1E1B18] transition-colors focus-within:border-[#234E3E] dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6] ${
          disabled ? 'opacity-60' : 'cursor-pointer'
        }`}
        onClick={() => {
          if (!disabled) setOpen((prev) => !prev);
        }}
      >
        <span
          className={`truncate ${
            value ? 'font-medium text-[#1E1B18] dark:text-[#EFECE6]' : 'text-[#6E675F] dark:text-[#A8A095]'
          }`}
        >
          {value || `${t.polytechnicLabel}: ${t.anyOption}`}
        </span>
        <div className="flex shrink-0 items-center gap-1">
          {value && !disabled && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
              }}
              aria-label={t.cancel}
              className="flex h-5 w-5 items-center justify-center rounded text-[#8A8277] hover:bg-[#EFECE4] hover:text-[#1E1B18] dark:hover:bg-[#2A2620] cursor-pointer"
            >
              <X className="h-3 w-3" />
            </button>
          )}
          <ChevronDown
            className={`h-3.5 w-3.5 text-[#8A8277] transition-transform ${open ? 'rotate-180' : ''}`}
          />
        </div>
      </div>

      {open && !disabled && (
        <div className="absolute right-0 left-0 z-50 mt-1 overflow-hidden rounded-xl border border-[#E5DFD3] bg-[#FCFBF8] shadow-xl dark:border-[#2E2A24] dark:bg-[#1C1A17]">
          <div className="border-b border-[#E5DFD3] p-2 dark:border-[#2E2A24]">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#8A8277]" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && trimmedQuery) {
                    e.preventDefault();
                    if (matches.length === 1) {
                      onChange(matches[0].name, matches[0]);
                    } else {
                      onChange(trimmedQuery);
                    }
                    setOpen(false);
                  }
                }}
                placeholder={t.searchInstitutionPlaceholder}
                className="h-8 w-full rounded-lg border border-[#E5DFD3] bg-white pr-2.5 pl-8 text-xs text-[#1E1B18] placeholder:text-[#8A8277] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
              />
            </div>
          </div>

          <div className="max-h-60 overflow-y-auto py-1">
            <button
              type="button"
              onClick={() => {
                onChange('');
                setOpen(false);
              }}
              className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs hover:bg-[#EFECE4] dark:hover:bg-[#27231E] cursor-pointer ${
                !value
                  ? 'font-semibold text-[#234E3E] dark:text-[#6EE7B7]'
                  : 'text-[#6E675F] dark:text-[#A8A095]'
              }`}
            >
              <span>{t.anyOption}</span>
            </button>

            {trimmedQuery && !hasExactMatch && (
              <button
                type="button"
                onClick={() => {
                  onChange(trimmedQuery);
                  setOpen(false);
                }}
                className="flex w-full items-center gap-1.5 border-y border-[#E5DFD3]/60 bg-[#EEF4F0]/70 px-3 py-2 text-left text-xs font-semibold text-[#234E3E] hover:bg-[#DDEAE2] dark:border-[#2E2A24] dark:bg-[#1E2E26]/70 dark:text-[#6EE7B7] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  {t.useCustomInstitution}: &ldquo;{trimmedQuery}&rdquo;
                </span>
              </button>
            )}

            {matches.length === 0 ? (
              <p className="px-3 py-3 text-center text-[11px] text-[#6E675F] dark:text-[#A8A095]">
                {t.noInstitutionResults}
              </p>
            ) : (
              matches.map((entry) => {
                const selected = value === entry.name;
                return (
                  <button
                    key={`${entry.boardId}-${entry.type}-${entry.name}`}
                    type="button"
                    onClick={() => {
                      onChange(entry.name, entry);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors hover:bg-[#EFECE4] dark:hover:bg-[#27231E] cursor-pointer ${
                      selected
                        ? 'bg-[#EEF4F0] font-semibold text-[#234E3E] dark:bg-[#1E2E26] dark:text-[#6EE7B7]'
                        : 'text-[#1E1B18] dark:text-[#EFECE6]'
                    }`}
                  >
                    <span className="truncate">{entry.name}</span>
                    <span className="shrink-0 text-[10px] text-[#8A8277]">
                      {formatBoardName(entry.boardId, lang).split(' ')[0]} ·{' '}
                      {formatInstitutionTypeName(entry.type, lang).split(' (')[0]}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
