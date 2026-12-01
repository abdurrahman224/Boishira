import { useState } from 'react';
import { BookOpen, GraduationCap, Loader2, PenTool, ShieldCheck, X } from 'lucide-react';
import {
  BATCH_OPTIONS,
  DEPARTMENT_OPTIONS,
  EDUCATION_BOARDS,
  INSTITUTION_TYPES,
  getSemestersForInstitutionType,
} from '../constants/academics';
import { COPY } from '../i18n';
import { apiFetchJson, setAuthToken } from '../utils/api';
import { SearchableInstitutionSelect } from './SearchableInstitutionSelect';
import type { LangCode, UserProfile, UserRole } from '../types';

interface AuthModalProps {
  lang: LangCode;
  adminSetupRequired: boolean;
  defaultRole?: UserRole;
  reasonMessage?: string;
  onClose: () => void;
  onAuthenticated: (user: UserProfile) => void;
}

export function AuthModal({
  lang,
  adminSetupRequired,
  defaultRole = 'user',
  reasonMessage,
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const t = COPY[lang];
  const [roleTab, setRoleTab] = useState<UserRole>(defaultRole);
  const [mode, setMode] = useState<'login' | 'register'>('login');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [educationBoard, setEducationBoard] = useState('');
  const [institutionType, setInstitutionType] = useState('');
  const [polytechnic, setPolytechnic] = useState('');
  const [department, setDepartment] = useState('');
  const [semester, setSemester] = useState('');
  const [batch, setBatch] = useState('');
  const [bio, setBio] = useState('');

  const availableSemesters = getSemestersForInstitutionType(institutionType);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (roleTab === 'admin') {
        if (adminSetupRequired) {
          const data = await apiFetchJson<{ user: UserProfile; token: string; error?: string }>(
            '/api/auth/admin/claim',
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ name, email, passcode: password }),
            }
          );
          setAuthToken(data.token);
          onAuthenticated(data.user);
          onClose();
          return;
        }

        const data = await apiFetchJson<{ user: UserProfile; token: string; error?: string }>(
          '/api/auth/admin/login',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: email.trim() || undefined, passcode: password }),
          }
        );
        setAuthToken(data.token);
        onAuthenticated(data.user);
        onClose();
        return;
      }

      if (mode === 'register') {
        const data = await apiFetchJson<{ user: UserProfile; token: string; error?: string }>(
          '/api/auth/register',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name,
              email,
              password,
              role: roleTab,
              education_board: educationBoard,
              institution_type: institutionType,
              polytechnic,
              department,
              semester,
              batch,
              bio,
            }),
          }
        );
        setAuthToken(data.token);
        onAuthenticated(data.user);
        onClose();
        return;
      }

      const data = await apiFetchJson<{ user: UserProfile; token: string; error?: string }>(
        '/api/auth/login',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        }
      );
      setAuthToken(data.token);
      onAuthenticated(data.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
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
        className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-[#E5DFD3] bg-[#FCFBF8] shadow-2xl dark:border-[#2E2A24] dark:bg-[#1C1A17]"
      >
        <div className="flex items-center justify-between border-b border-[#E5DFD3] px-5 py-3.5 dark:border-[#2E2A24]">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-[#234E3E] dark:text-[#6EE7B7]" />
            <h2 className="font-reader-serif text-base font-semibold text-[#1E1B18] dark:text-[#EFECE6]">
              {roleTab === 'admin' && adminSetupRequired
                ? t.claimAdminTitle
                : mode === 'register' && roleTab !== 'admin'
                ? t.createAccountTitle
                : t.signInTitle}
            </h2>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label={t.close}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6E675F] hover:bg-[#EFECE4] dark:text-[#A8A095] dark:hover:bg-[#2A2620] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="min-h-0 flex-1 overflow-y-auto p-5 space-y-4">
          {reasonMessage && (
            <div className="rounded-lg border border-[#234E3E]/25 bg-[#EEF4F0] px-3 py-2 text-xs font-medium text-[#234E3E] dark:border-[#3D7A62]/40 dark:bg-[#1E2E26] dark:text-[#6EE7B7]">
              {reasonMessage}
            </div>
          )}

          {/* 3-Role Switcher */}
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#EBE6DC] p-1 dark:bg-[#23201B]">
            <button
              type="button"
              onClick={() => {
                setRoleTab('user');
                setError('');
              }}
              className={`flex items-center justify-center gap-1.5 rounded-md px-2 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                roleTab === 'user'
                  ? 'bg-[#FCFBF8] text-[#1E1B18] shadow-xs dark:bg-[#322E27] dark:text-[#EFECE6]'
                  : 'text-[#6E675F] hover:text-[#1E1B18] dark:text-[#A8A095]'
              }`}
            >
              <GraduationCap className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{t.roleUserLabel}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setRoleTab('author');
                setError('');
              }}
              className={`flex items-center justify-center gap-1.5 rounded-md px-2 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                roleTab === 'author'
                  ? 'bg-[#FCFBF8] text-[#1E1B18] shadow-xs dark:bg-[#322E27] dark:text-[#EFECE6]'
                  : 'text-[#6E675F] hover:text-[#1E1B18] dark:text-[#A8A095]'
              }`}
            >
              <PenTool className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{t.roleAuthorLabel}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setRoleTab('admin');
                setError('');
              }}
              className={`flex items-center justify-center gap-1.5 rounded-md px-2 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                roleTab === 'admin'
                  ? 'bg-[#FCFBF8] text-[#1E1B18] shadow-xs dark:bg-[#322E27] dark:text-[#EFECE6]'
                  : 'text-[#6E675F] hover:text-[#1E1B18] dark:text-[#A8A095]'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{t.roleAdminLabel}</span>
            </button>
          </div>

          {roleTab !== 'admin' && (
            <div className="flex items-center gap-4 border-b border-[#E5DFD3] text-xs font-semibold dark:border-[#2E2A24]">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`border-b-2 pb-2 transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'border-[#234E3E] text-[#234E3E] dark:border-[#6EE7B7] dark:text-[#6EE7B7]'
                    : 'border-transparent text-[#6E675F] dark:text-[#A8A095]'
                }`}
              >
                {t.signInTab}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`border-b-2 pb-2 transition-colors cursor-pointer ${
                  mode === 'register'
                    ? 'border-[#234E3E] text-[#234E3E] dark:border-[#6EE7B7] dark:text-[#6EE7B7]'
                    : 'border-transparent text-[#6E675F] dark:text-[#A8A095]'
                }`}
              >
                {t.registerTab}
              </button>
            </div>
          )}

          {roleTab === 'admin' && (
            <p className="text-xs leading-relaxed text-[#6E675F] dark:text-[#A8A095]">
              {adminSetupRequired ? t.claimAdminSubtitle : t.adminLoginSubtitle}
            </p>
          )}

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
              {error}
            </div>
          )}

          {((roleTab === 'admin' && adminSetupRequired) ||
            (roleTab !== 'admin' && mode === 'register')) && (
            <div>
              <label className="mb-1 block text-xs font-medium text-[#1E1B18] dark:text-[#EFECE6]">
                {t.fullNameLabel}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={roleTab === 'author' ? 'e.g. Tanvir Ahmed' : 'e.g. Rafiqul Islam'}
                className="h-10 w-full rounded-lg border border-[#E5DFD3] bg-white px-3 text-sm text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
              />
            </div>
          )}

          {(roleTab !== 'admin' || adminSetupRequired) && (
            <div>
              <label className="mb-1 block text-xs font-medium text-[#1E1B18] dark:text-[#EFECE6]">
                {t.emailLabel}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="h-10 w-full rounded-lg border border-[#E5DFD3] bg-white px-3 text-sm text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
              />
            </div>
          )}

          {roleTab === 'admin' && !adminSetupRequired && (
            <div>
              <label className="mb-1 block text-xs font-medium text-[#1E1B18] dark:text-[#EFECE6]">
                {t.emailLabel} ({lang === 'bn' ? 'ঐচ্ছিক' : 'optional'})
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@openfolio.local"
                className="h-10 w-full rounded-lg border border-[#E5DFD3] bg-white px-3 text-sm text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-[#1E1B18] dark:text-[#EFECE6]">
              {roleTab === 'admin' ? t.passcodeLabel : t.passwordLabel}
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              className="h-10 w-full rounded-lg border border-[#E5DFD3] bg-white px-3 text-sm text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
            />
          </div>

          {roleTab === 'user' && mode === 'register' && (
            <div className="grid grid-cols-1 gap-3 border-t border-[#E5DFD3] pt-3 sm:grid-cols-2 dark:border-[#2E2A24]">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#1E1B18] dark:text-[#EFECE6]">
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
                <label className="mb-1 block text-xs font-medium text-[#1E1B18] dark:text-[#EFECE6]">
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
                <label className="mb-1 block text-xs font-medium text-[#1E1B18] dark:text-[#EFECE6]">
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
                <label className="mb-1 block text-xs font-medium text-[#1E1B18] dark:text-[#EFECE6]">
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
                <label className="mb-1 block text-xs font-medium text-[#1E1B18] dark:text-[#EFECE6]">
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
                <label className="mb-1 block text-xs font-medium text-[#1E1B18] dark:text-[#EFECE6]">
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
          )}

          {roleTab === 'author' && mode === 'register' && (
            <div>
              <label className="mb-1 block text-xs font-medium text-[#1E1B18] dark:text-[#EFECE6]">
                {t.authorBioLabel}
              </label>
              <input
                type="text"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder={
                  lang === 'bn'
                    ? 'যেমন: ডিপ্লোমা সিএসটি ও প্রোগ্রামিং লেখক'
                    : 'e.g. Polytechnic CST & Engineering Author'
                }
                className="h-10 w-full rounded-lg border border-[#E5DFD3] bg-white px-3 text-sm text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
              />
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="h-10 rounded-lg border border-[#E5DFD3] px-4 text-xs font-medium text-[#1E1B18] hover:bg-[#EFECE4] dark:border-[#2E2A24] dark:text-[#EFECE6] dark:hover:bg-[#27231E] cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#234E3E] px-5 text-xs font-semibold text-[#FCFBF8] hover:bg-[#1B3D30] disabled:opacity-60 cursor-pointer"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>
                {roleTab === 'admin' && adminSetupRequired
                  ? t.claimAdminTitle
                  : mode === 'register' && roleTab !== 'admin'
                  ? t.createAccountTitle
                  : t.signInTab}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
