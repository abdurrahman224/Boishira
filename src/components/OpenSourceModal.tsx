import { useEffect, useState } from 'react';
import { Check, Copy, Database, Scale, X } from 'lucide-react';
import { COPY } from '../i18n';
import type { LangCode } from '../types';

interface OpenSourceModalProps {
  lang: LangCode;
  onClose: () => void;
}

export function OpenSourceModal({ lang, onClose }: OpenSourceModalProps) {
  const t = COPY[lang];
  const [schemaSql, setSchemaSql] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    fetch('/api/schema/mysql')
      .then((res) => (res.ok ? res.text() : ''))
      .then((txt) => setSchemaSql(txt))
      .catch(() => setSchemaSql(''));

    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleCopy = async () => {
    if (!schemaSql) return;
    await navigator.clipboard.writeText(schemaSql);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1B18]/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-xl border border-[#E5DFD3] bg-[#FCFBF8] shadow-xl dark:border-[#2E2A24] dark:bg-[#1C1A17]">
        <div className="flex items-center justify-between border-b border-[#E5DFD3] px-6 py-4 dark:border-[#2E2A24]">
          <div className="flex items-center gap-2">
            <Scale className="h-4 w-4 text-[#234E3E] dark:text-[#6EE7B7]" />
            <h2 className="text-sm font-semibold text-[#1E1B18] dark:text-[#EFECE6]">
              {t.openSourceTitle}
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

        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          <p className="text-xs leading-relaxed text-[#6E675F] dark:text-[#A8A095]">
            {t.openSourceDesc}
          </p>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-medium text-[#1E1B18] dark:text-[#EFECE6]">
                <Database className="h-3.5 w-3.5 text-[#234E3E] dark:text-[#6EE7B7]" />
                <span>database/mysql_schema.sql</span>
              </div>
              <button
                type="button"
                onClick={handleCopy}
                disabled={!schemaSql}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5DFD3] px-3 py-1 text-xs font-medium text-[#1E1B18] hover:bg-[#EFECE4] dark:border-[#2E2A24] dark:text-[#EFECE6] cursor-pointer"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[#234E3E]" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? t.copiedSql : t.copySql}</span>
              </button>
            </div>
            <pre className="max-h-64 overflow-auto rounded-lg border border-[#E5DFD3] bg-[#F6F3EC] p-4 font-mono-tabular text-[11px] leading-relaxed text-[#1E1B18] dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]">
              {schemaSql || 'Loading...'}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
