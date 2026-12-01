import { FileUp, X } from 'lucide-react';
import { COPY } from '../i18n';
import type { LangCode } from '../types';

interface UploadProgressModalProps {
  lang: LangCode;
  fileName: string;
  progress: number;
  finalizing: boolean;
  onCancel: () => void;
}

export function UploadProgressModal({
  lang,
  fileName,
  progress,
  finalizing,
  onCancel,
}: UploadProgressModalProps) {
  const t = COPY[lang];
  const clamped = Math.max(0, Math.min(100, Math.round(progress)));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs">
      <div className="w-full max-w-sm rounded-xl border border-[#E5DFD3] bg-[#FCFBF8] p-5 shadow-2xl dark:border-[#2E2A24] dark:bg-[#1C1A17]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EEF4F0] text-[#234E3E] dark:bg-[#1E2E26] dark:text-[#6EE7B7]">
              <FileUp className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-[#1E1B18] dark:text-[#EFECE6]">
                {finalizing ? t.finalizingPdf : t.uploadModalTitle}
              </h3>
              <p className="truncate text-xs text-[#6E675F] dark:text-[#A8A095]">
                {fileName}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={finalizing}
            onClick={onCancel}
            title={t.cancelUpload}
            aria-label={t.cancelUpload}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#6E675F] hover:bg-[#EFECE4] disabled:opacity-40 dark:text-[#A8A095] dark:hover:bg-[#27231E] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="text-[#6E675F] dark:text-[#A8A095]">
              {finalizing ? t.finalizingPdf : t.uploading}
            </span>
            <span className="font-mono-tabular font-semibold text-[#234E3E] dark:text-[#6EE7B7]">
              {clamped}%
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#EBE6DC] dark:bg-[#2E2A24]">
            <div
              style={{ width: `${clamped}%` }}
              className="h-full rounded-full bg-[#234E3E] transition-all duration-150 dark:bg-[#3D7A62]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
