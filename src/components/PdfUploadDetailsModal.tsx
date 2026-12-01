import { useState } from 'react';
import { Globe, Lock, Upload, X } from 'lucide-react';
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

export interface UploadMetadataOptions {
  title: string;
  category: string;
  visibility: DocumentVisibility;
  education_board: string;
  institution_type: string;
  polytechnic: string;
  department: string;
  semester: string;
  batch: string;
}

interface PdfUploadDetailsModalProps {
  lang: LangCode;
  fileName: string;
  user: UserProfile;
  onCancel: () => void;
  onConfirm: (meta: UploadMetadataOptions) => void;
}

export function PdfUploadDetailsModal({
  lang,
  fileName,
  user,
  onCancel,
  onConfirm,
}: PdfUploadDetailsModalProps) {
  const t = COPY[lang];
  const initialTitle = fileName.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim();

  const [title, setTitle] = useState(initialTitle || 'Untitled PDF');
  const [category, setCategory] = useState(user.role === 'author' ? 'Engineering' : 'Uploaded');
  const [visibility, setVisibility] = useState<DocumentVisibility>(
    user.role === 'author' || user.role === 'admin' ? 'public' : 'private'
  );
  const [educationBoard, setEducationBoard] = useState(user.education_board || '');
  const [institutionType, setInstitutionType] = useState(user.institution_type || '');
  const [polytechnic, setPolytechnic] = useState(user.polytechnic || '');
  const [department, setDepartment] = useState(user.department || '');
  const [semester, setSemester] = useState(user.semester || '');
  const [batch, setBatch] = useState(user.batch || '');

  const isAuthor = user.role === 'author';
  const availableSemesters = getSemestersForInstitutionType(institutionType);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={onCancel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-[#E5DFD3] bg-[#FCFBF8] shadow-2xl dark:border-[#2E2A24] dark:bg-[#1C1A17]"
      >
        <div className="flex items-center justify-between border-b border-[#E5DFD3] px-5 py-3.5 dark:border-[#2E2A24]">
          <div className="flex items-center gap-2">
            <Upload className="h-4 w-4 text-[#234E3E] dark:text-[#6EE7B7]" />
            <h2 className="font-reader-serif text-base font-semibold text-[#1E1B18] dark:text-[#EFECE6]">
              {t.uploadBookDetailsTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label={t.close}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6E675F] hover:bg-[#EFECE4] dark:text-[#A8A095] dark:hover:bg-[#2A2620] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onConfirm({
              title: title.trim() || initialTitle || 'Untitled PDF',
              category: category.trim() || 'Uploaded',
              visibility: isAuthor ? 'public' : visibility,
              education_board: educationBoard,
              institution_type: institutionType,
              polytechnic,
              department,
              semester,
              batch,
            });
          }}
          className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5"
        >
          <p className="truncate font-mono-tabular text-xs text-[#6E675F] dark:text-[#A8A095]">
            {fileName}
          </p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-[#1E1B18] dark:text-[#EFECE6]">
                {t.bookNameLabel}
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="font-reader-serif h-10 w-full rounded-lg border border-[#E5DFD3] bg-white px-3 text-sm text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-[#1E1B18] dark:text-[#EFECE6]">
                {t.categoryLabel}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#E5DFD3] bg-white px-2.5 text-xs text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
              >
                <option value="Uploaded">Uploaded / Class Notes</option>
                <option value="Technology">Technology</option>
                <option value="Engineering">Engineering</option>
                <option value="Science">Science</option>
                <option value="Literature">Literature</option>
              </select>
            </div>
          </div>

          {isAuthor ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
              {t.authorPendingNotice}
            </div>
          ) : (
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-[#1E1B18] dark:text-[#EFECE6]">
                {t.visibilityLabel}
              </span>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setVisibility('private')}
                  className={`flex items-start gap-2.5 rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                    visibility === 'private'
                      ? 'border-[#234E3E] bg-[#EEF4F0] dark:border-[#6EE7B7] dark:bg-[#1E2E26]'
                      : 'border-[#E5DFD3] bg-white dark:border-[#2E2A24] dark:bg-[#151310]'
                  }`}
                >
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#234E3E] dark:text-[#6EE7B7]" />
                  <div>
                    <div className="text-xs font-semibold text-[#1E1B18] dark:text-[#EFECE6]">
                      {t.visibilityPrivate}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-snug text-[#6E675F] dark:text-[#A8A095]">
                      {t.visibilityPrivateHint}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setVisibility('public')}
                  className={`flex items-start gap-2.5 rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                    visibility === 'public'
                      ? 'border-[#234E3E] bg-[#EEF4F0] dark:border-[#6EE7B7] dark:bg-[#1E2E26]'
                      : 'border-[#E5DFD3] bg-white dark:border-[#2E2A24] dark:bg-[#151310]'
                  }`}
                >
                  <Globe className="mt-0.5 h-4 w-4 shrink-0 text-[#234E3E] dark:text-[#6EE7B7]" />
                  <div>
                    <div className="text-xs font-semibold text-[#1E1B18] dark:text-[#EFECE6]">
                      {t.visibilityPublic}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-snug text-[#6E675F] dark:text-[#A8A095]">
                      {t.visibilityPublicHint}
                    </p>
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* Education Board / Institution / Department / Semester / Batch tags */}
          <div className="grid grid-cols-1 gap-3 border-t border-[#E5DFD3] pt-3 sm:grid-cols-2 dark:border-[#2E2A24]">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#1E1B18] dark:text-[#EFECE6]">
                {t.educationBoardLabel}
              </label>
              <select
                value={educationBoard}
                onChange={(e) => setEducationBoard(e.target.value)}
                className="h-9 w-full rounded-lg border border-[#E5DFD3] bg-white px-2.5 text-xs text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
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
                className="h-9 w-full rounded-lg border border-[#E5DFD3] bg-white px-2.5 text-xs text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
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
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-[#1E1B18] dark:text-[#EFECE6]">
                {t.departmentLabel}
              </label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="h-9 w-full rounded-lg border border-[#E5DFD3] bg-white px-2.5 text-xs text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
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
                className="h-9 w-full rounded-lg border border-[#E5DFD3] bg-white px-2.5 text-xs text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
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
                className="h-9 w-full rounded-lg border border-[#E5DFD3] bg-white px-2.5 text-xs text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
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

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="h-10 rounded-lg border border-[#E5DFD3] px-4 text-xs font-medium text-[#1E1B18] hover:bg-[#EFECE4] dark:border-[#2E2A24] dark:text-[#EFECE6] cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#234E3E] px-5 text-xs font-semibold text-[#FCFBF8] hover:bg-[#1B3D30] cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{t.startUploadBtn}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
