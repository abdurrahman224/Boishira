import { useState } from 'react';
import { Check, GraduationCap, Loader2, LogOut, PenTool, ShieldCheck } from 'lucide-react';
import {
  BATCH_OPTIONS,
  DEPARTMENT_OPTIONS,
  EDUCATION_BOARDS,
  INSTITUTION_TYPES,
  getSemestersForInstitutionType,
} from '../constants/academics';
import { COPY } from '../i18n';
import { apiFetchJson } from '../utils/api';
import { SearchableInstitutionSelect } from './SearchableInstitutionSelect';
import type { LangCode, UserProfile } from '../types';

interface AccountPanelProps {
  lang: LangCode;
  user: UserProfile;
  onUpdated: (user: UserProfile) => void;
  onSignOut: () => void;
}

export function AccountPanel({ lang, user, onUpdated, onSignOut }: AccountPanelProps) {
  const t = COPY[lang];
  const [name, setName] = useState(user.name);
  const [educationBoard, setEducationBoard] = useState(user.education_board || '');
  const [institutionType, setInstitutionType] = useState(user.institution_type || '');
  const [polytechnic, setPolytechnic] = useState(user.polytechnic || '');
  const [department, setDepartment] = useState(user.department || '');
  const [semester, setSemester] = useState(user.semester || '');
  const [batch, setBatch] = useState(user.batch || '');
  const [bio, setBio] = useState(user.bio || '');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState('');

  const availableSemesters = getSemestersForInstitutionType(institutionType);

  const roleLabel =
    user.role === 'admin'
      ? t.roleAdminLabel
      : user.role === 'author'
      ? t.roleAuthorLabel
      : t.roleUserLabel;

  const RoleIcon =
    user.role === 'admin' ? ShieldCheck : user.role === 'author' ? PenTool : GraduationCap;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSavedNotice(false);
    setSaving(true);
    try {
      const data = await apiFetchJson<{ user: UserProfile; error?: string }>('/api/auth/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          education_board: educationBoard,
          institution_type: institutionType,
          polytechnic,
          department,
          semester,
          batch,
          bio,
        }),
      });
      onUpdated(data.user);
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2600);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="rounded-xl border border-[#E5DFD3] bg-[#FCFBF8] p-6 dark:border-[#2E2A24] dark:bg-[#1C1A17]">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5DFD3] pb-5 dark:border-[#2E2A24]">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#234E3E] dark:text-[#6EE7B7]">
              <RoleIcon className="h-4 w-4" />
              <span>{roleLabel}</span>
              <span className="text-[#8A8277]">·</span>
              <span className="font-mono-tabular font-normal text-[#6E675F] dark:text-[#A8A095]">
                {user.email}
              </span>
            </div>
            <h1 className="font-reader-serif mt-1.5 text-2xl font-semibold text-[#1E1B18] dark:text-[#EFECE6]">
              {t.accountSettingsTitle}
            </h1>
          </div>

          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E5DFD3] bg-white px-3.5 text-xs font-medium text-[#1E1B18] hover:bg-[#EFECE4] dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6] dark:hover:bg-[#27231E] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{t.signOut}</span>
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-6 space-y-5">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#1E1B18] dark:text-[#EFECE6]">
              {t.fullNameLabel}
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-10 w-full rounded-lg border border-[#E5DFD3] bg-white px-3 text-sm text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
            />
          </div>

          {user.role === 'author' && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#1E1B18] dark:text-[#EFECE6]">
                {t.authorBioLabel}
              </label>
              <input
                type="text"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#E5DFD3] bg-white px-3 text-sm text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
              />
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 border-t border-[#E5DFD3] pt-5 sm:grid-cols-2 dark:border-[#2E2A24]">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#1E1B18] dark:text-[#EFECE6]">
                {t.educationBoardLabel}
              </label>
              <select
                value={educationBoard}
                onChange={(e) => setEducationBoard(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#E5DFD3] bg-white px-2.5 text-xs text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
              >
                <option value="">{t.anyOption}</option>
                {EDUCATION_BOARDS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {lang === 'bn' ? b.nameBn : b.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#1E1B18] dark:text-[#EFECE6]">
                {t.institutionTypeLabel}
              </label>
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
                className="h-10 w-full rounded-lg border border-[#E5DFD3] bg-white px-2.5 text-xs text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
              >
                <option value="">{t.anyOption}</option>
                {INSTITUTION_TYPES.map((it) => (
                  <option key={it.id} value={it.id}>
                    {lang === 'bn' ? it.nameBn : it.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-[#1E1B18] dark:text-[#EFECE6]">
                {t.polytechnicLabel}
              </label>
              <SearchableInstitutionSelect
                lang={lang}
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

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-[#1E1B18] dark:text-[#EFECE6]">
                {t.departmentLabel}
              </label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#E5DFD3] bg-white px-2.5 text-xs text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
              >
                <option value="">{t.anyOption}</option>
                {DEPARTMENT_OPTIONS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#1E1B18] dark:text-[#EFECE6]">
                {t.semesterLabel}
              </label>
              <select
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#E5DFD3] bg-white px-2.5 text-xs text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
              >
                <option value="">{t.anyOption}</option>
                {availableSemesters.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#1E1B18] dark:text-[#EFECE6]">
                {t.batchLabel}
              </label>
              <select
                value={batch}
                onChange={(e) => setBatch(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#E5DFD3] bg-white px-2.5 text-xs text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
              >
                <option value="">{t.anyOption}</option>
                {BATCH_OPTIONS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-xs font-medium text-[#234E3E] dark:text-[#6EE7B7]">
              {savedNotice && (
                <span className="inline-flex items-center gap-1">
                  <Check className="h-3.5 w-3.5" />
                  {t.accountSavedNotice}
                </span>
              )}
            </span>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#234E3E] px-5 text-xs font-semibold text-[#FCFBF8] hover:bg-[#1B3D30] disabled:opacity-60 cursor-pointer"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{t.save}</span>
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
