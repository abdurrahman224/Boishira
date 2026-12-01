import { useEffect, useState } from 'react';
import { Globe, Link2, Lock, X } from 'lucide-react';
import {
  BATCH_OPTIONS,
  DEPARTMENT_OPTIONS,
  EDUCATION_BOARDS,
  INSTITUTION_TYPES,
  getSemestersForInstitutionType,
} from '../constants/academics';
import { COPY } from '../i18n';
import { SearchableInstitutionSelect } from './SearchableInstitutionSelect';
import type { DocumentVisibility, LangCode, UserProfile } from '../types';

export interface ImportUrlMetadata {
  visibility: DocumentVisibility;
  education_board: string;
  institution_type: string;
  polytechnic: string;
  department: string;
  semester: string;
  batch: string;
}

interface ImportUrlModalProps {
  lang: LangCode;
  user: UserProfile | null;
  onClose: () => void;
  onImport: (url: string, title: string, meta: ImportUrlMetadata) => Promise<void>;
}

export function ImportUrlModal({ lang, user, onClose, onImport }: ImportUrlModalProps) {
  const t = COPY[lang];
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const availableSemesters = getSemestersForInstitutionType(institutionType);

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
      await onImport(url.trim(), title.trim(), {
        visibility: isAuthor ? 'public' : visibility,
        education_board: educationBoard,
        institution_type: institutionType,
        polytechnic,
        department,
        semester,
        batch,
      });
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
      <div className="w-full max-w-lg rounded-xl border border-[#E5DFD3] bg-[#FCFBF8] p-6 shadow-xl dark:border-[#2E2A24] dark:bg-[#1C1A17]">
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

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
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
            placeholder={`${t.bookNameLabel} (${lang === 'bn' ? 'ঐচ্ছিক' : 'optional'})`}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-lg border border-[#E5DFD3] bg-white px-3 py-2 text-sm text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
          />

          {isAuthor ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
              {t.authorPendingNotice}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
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

          <div className="grid grid-cols-2 gap-2">
            <select
              value={educationBoard}
              onChange={(e) => setEducationBoard(e.target.value)}
              className="h-9 rounded-lg border border-[#E5DFD3] bg-white px-2 text-xs text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
            >
              <option value="">{t.educationBoardLabel}: {t.anyOption}</option>
              {EDUCATION_BOARDS.map((b) => (
                <option key={b.id} value={b.id}>
                  {lang === 'bn' ? b.nameBn : b.nameEn}
                </option>
              ))}
            </select>
            <select
              value={institutionType}
              onChange={(e) => {
                const nextType = e.target.value;
                setInstitutionType(nextType);
                const allowed = getSemestersForInstitutionType(nextType);
                if (semester && !allowed.includes(semester)) {
                  setSemester('');
                }
              }}
              className="h-9 rounded-lg border border-[#E5DFD3] bg-white px-2 text-xs text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
            >
              <option value="">{t.institutionTypeLabel}: {t.anyOption}</option>
              {INSTITUTION_TYPES.map((it) => (
                <option key={it.id} value={it.id}>
                  {lang === 'bn' ? it.nameBn : it.nameEn}
                </option>
              ))}
            </select>
            <div className="col-span-2">
              <SearchableInstitutionSelect
                lang={lang}
                compact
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
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="h-9 rounded-lg border border-[#E5DFD3] bg-white px-2 text-xs text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
            >
              <option value="">{t.departmentLabel}: {t.anyOption}</option>
              {DEPARTMENT_OPTIONS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <select
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              className="h-9 rounded-lg border border-[#E5DFD3] bg-white px-2 text-xs text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
            >
              <option value="">{t.semesterLabel}: {t.anyOption}</option>
              {availableSemesters.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              value={batch}
              onChange={(e) => setBatch(e.target.value)}
              className="col-span-2 h-9 rounded-lg border border-[#E5DFD3] bg-white px-2 text-xs text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
            >
              <option value="">{t.batchLabel}: {t.anyOption}</option>
              {BATCH_OPTIONS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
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
