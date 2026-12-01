import { useCallback, useEffect, useState } from 'react';
import { BookOpen, Camera, Eye, Loader2, PenTool, RefreshCw, Trash2, Upload, X } from 'lucide-react';
import { COPY } from '../i18n';
import { apiFetchJson, authFetch } from '../utils/api';
import type { AuthorDashboardData, LangCode, PdfDocumentRecord, UserProfile } from '../types';

interface AuthorStudioViewProps {
  lang: LangCode;
  user: UserProfile;
  onTriggerUpload: () => void;
  onOpenCameraBook: () => void;
  onOpenDocument: (doc: PdfDocumentRecord) => void;
  onDeletedDocument: (docId: string) => void;
}

export function AuthorStudioView({
  lang,
  user,
  onTriggerUpload,
  onOpenCameraBook,
  onOpenDocument,
  onDeletedDocument,
}: AuthorStudioViewProps) {
  const t = COPY[lang];
  const [data, setData] = useState<AuthorDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetchJson<AuthorDashboardData & { error?: string }>(
        '/api/author/dashboard'
      );
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load author dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const handleDelete = async (doc: PdfDocumentRecord) => {
    try {
      const res = await authFetch(`/api/documents/${doc.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || 'Failed to delete book.');
      }
      setConfirmDeleteId(null);
      onDeletedDocument(doc.id);
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const formatApprovalLabel = (status: PdfDocumentRecord['approval_status']) => {
    if (status === 'approved') return t.statusApproved;
    if (status === 'rejected') return t.statusRejected;
    return t.statusPending;
  };

  const formatApprovalColor = (status: PdfDocumentRecord['approval_status']) => {
    if (status === 'approved') return 'text-[#234E3E] dark:text-[#6EE7B7]';
    if (status === 'rejected') return 'text-red-700 dark:text-red-400';
    return 'text-[#B45309] dark:text-amber-400';
  };

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8">
      {/* Studio Header & Primary Author Actions */}
      <div className="flex flex-col gap-4 border-b border-[#E5DFD3] pb-6 sm:flex-row sm:items-end sm:justify-between dark:border-[#2E2A24]">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#234E3E] dark:text-[#6EE7B7]">
            <PenTool className="h-3.5 w-3.5" />
            <span>{user.name}</span>
            {user.bio && (
              <>
                <span className="text-[#8A8277]">·</span>
                <span className="font-normal text-[#6E675F] dark:text-[#A8A095]">{user.bio}</span>
              </>
            )}
          </div>
          <h1 className="font-reader-serif mt-1 text-2xl font-semibold text-[#1E1B18] dark:text-[#EFECE6]">
            {t.authorStudioTitle}
          </h1>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#6E675F] dark:text-[#A8A095]">
            {t.authorStudioSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadDashboard()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E5DFD3] bg-[#FCFBF8] px-3 text-xs font-medium text-[#1E1B18] hover:bg-[#EFECE4] dark:border-[#2E2A24] dark:bg-[#1C1A17] dark:text-[#EFECE6] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onOpenCameraBook}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#234E3E]/30 bg-[#EEF4F0] px-3.5 text-xs font-semibold text-[#234E3E] hover:bg-[#DDEAE2] dark:border-[#3D7A62]/50 dark:bg-[#1E2E26] dark:text-[#6EE7B7] cursor-pointer"
          >
            <Camera className="h-3.5 w-3.5" />
            <span>{t.authorAddCameraBtn}</span>
          </button>
          <button
            type="button"
            onClick={onTriggerUpload}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#234E3E] px-4 text-xs font-semibold text-[#FCFBF8] hover:bg-[#1B3D30] cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>{t.authorAddPdfBtn}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-[#234E3E] dark:text-[#6EE7B7]" />
        </div>
      ) : data ? (
        <div className="mt-6 space-y-8">
          {/* KPI Summary Strip */}
          <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: t.authorTotalBooks, value: data.summary.totalBooks },
              { label: t.authorApprovedBooks, value: data.summary.approvedBooks },
              { label: t.authorPendingBooks, value: data.summary.pendingBooks },
              { label: t.authorTotalReaders, value: data.summary.totalReaders },
              { label: t.authorTotalOpens, value: data.summary.totalOpens },
              { label: t.authorAvgProgress, value: `${data.summary.avgProgressPct}%` },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-xl border border-[#E5DFD3] bg-[#FCFBF8] p-4 dark:border-[#2E2A24] dark:bg-[#1C1A17]"
              >
                <div className="text-[11px] font-medium text-[#6E675F] dark:text-[#A8A095]">
                  {kpi.label}
                </div>
                <div className="mt-1.5 font-mono-tabular text-2xl font-semibold text-[#1E1B18] tabular-nums dark:text-[#EFECE6]">
                  {kpi.value}
                </div>
              </div>
            ))}
          </section>

          {/* Author's Published Books Table */}
          <section className="rounded-xl border border-[#E5DFD3] bg-[#FCFBF8] dark:border-[#2E2A24] dark:bg-[#1C1A17]">
            <div className="border-b border-[#E5DFD3] px-5 py-3.5 dark:border-[#2E2A24]">
              <h2 className="text-xs font-semibold tracking-wide text-[#6E675F] uppercase dark:text-[#A8A095]">
                {t.authorBooksTableTitle} ({data.books.length})
              </h2>
            </div>

            {data.books.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                <BookOpen className="h-7 w-7 text-[#8A8277]" />
                <p className="mt-3 max-w-md text-xs leading-relaxed text-[#6E675F] dark:text-[#A8A095]">
                  {t.authorEmptyBooks}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E5DFD3] text-[11px] font-semibold text-[#6E675F] dark:border-[#2E2A24] dark:text-[#A8A095]">
                      <th className="px-5 py-3">{t.bookNameLabel}</th>
                      <th className="px-4 py-3">{t.semesterLabel}</th>
                      <th className="px-4 py-3">{lang === 'bn' ? 'অবস্থা' : 'Status'}</th>
                      <th className="px-4 py-3 text-right">{t.authorTotalReaders}</th>
                      <th className="px-4 py-3 text-right">{t.authorTotalOpens}</th>
                      <th className="px-4 py-3 text-right">{t.authorAvgProgress}</th>
                      <th className="px-5 py-3 text-right">{lang === 'bn' ? 'অ্যাকশন' : 'Actions'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5DFD3] dark:divide-[#2E2A24]">
                    {data.books.map((book) => {
                      const isConfirming = confirmDeleteId === book.id;
                      return (
                        <tr
                          key={book.id}
                          className="transition-colors hover:bg-[#F6F3EC]/70 dark:hover:bg-[#151310]/60"
                        >
                          <td className="px-5 py-3.5">
                            <div className="font-reader-serif text-sm font-semibold text-[#1E1B18] dark:text-[#EFECE6]">
                              {book.title}
                            </div>
                            <div className="mt-0.5 font-mono-tabular text-[11px] text-[#6E675F] dark:text-[#A8A095]">
                              {book.category} · {book.page_count} {t.pagesLabel}
                              {book.rejection_reason ? ` · Note: ${book.rejection_reason}` : ''}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-[#6E675F] dark:text-[#A8A095]">
                            {[book.semester, book.batch, book.department].filter(Boolean).join(' · ') ||
                              '—'}
                          </td>
                          <td className={`px-4 py-3.5 font-semibold ${formatApprovalColor(book.approval_status)}`}>
                            {formatApprovalLabel(book.approval_status)}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono-tabular tabular-nums text-[#1E1B18] dark:text-[#EFECE6]">
                            {book.unique_readers ?? 0}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono-tabular tabular-nums text-[#1E1B18] dark:text-[#EFECE6]">
                            {book.total_opens ?? 0}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono-tabular tabular-nums text-[#1E1B18] dark:text-[#EFECE6]">
                            {book.avg_progress_pct ?? 0}%
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onOpenDocument(book)}
                                className="inline-flex h-7 items-center gap-1 rounded-md border border-[#E5DFD3] px-2.5 text-[11px] font-medium text-[#1E1B18] hover:bg-[#EFECE4] dark:border-[#2E2A24] dark:text-[#EFECE6] cursor-pointer"
                              >
                                <Eye className="h-3 w-3" />
                                <span>{t.pdfView}</span>
                              </button>
                              {isConfirming ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => void handleDelete(book)}
                                    className="h-7 rounded-md bg-red-600 px-2.5 text-[11px] font-semibold text-white hover:bg-red-700 cursor-pointer"
                                  >
                                    {t.confirmDelete}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="flex h-7 w-7 items-center justify-center rounded-md text-[#6E675F] hover:bg-[#EFECE4] cursor-pointer"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(book.id)}
                                  aria-label={t.deletePdf}
                                  className="flex h-7 w-7 items-center justify-center rounded-md text-[#8A8277] hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/30 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Recent Readers List */}
          <section className="rounded-xl border border-[#E5DFD3] bg-[#FCFBF8] dark:border-[#2E2A24] dark:bg-[#1C1A17]">
            <div className="border-b border-[#E5DFD3] px-5 py-3.5 dark:border-[#2E2A24]">
              <h2 className="text-xs font-semibold tracking-wide text-[#6E675F] uppercase dark:text-[#A8A095]">
                {t.authorRecentReadersTitle} ({data.recentReaders.length})
              </h2>
            </div>

            {data.recentReaders.length === 0 ? (
              <p className="px-5 py-8 text-xs text-[#6E675F] dark:text-[#A8A095]">
                {t.authorNoReadersYet}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E5DFD3] text-[11px] font-semibold text-[#6E675F] dark:border-[#2E2A24] dark:text-[#A8A095]">
                      <th className="px-5 py-3">{lang === 'bn' ? 'পাঠক' : 'Reader'}</th>
                      <th className="px-4 py-3">{t.bookNameLabel}</th>
                      <th className="px-4 py-3">{t.polytechnicLabel}</th>
                      <th className="px-5 py-3 text-right">{t.readProgressLabel}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5DFD3] dark:divide-[#2E2A24]">
                    {data.recentReaders.map((r, i) => {
                      const pct = Math.min(
                        100,
                        Math.round((Math.max(1, r.max_page_reached) / Math.max(1, r.page_count)) * 100)
                      );
                      return (
                        <tr key={`${r.document_id}-${i}`}>
                          <td className="px-5 py-3 font-medium text-[#1E1B18] dark:text-[#EFECE6]">
                            {r.reader_name}
                          </td>
                          <td className="px-4 py-3 text-[#1E1B18] dark:text-[#EFECE6]">
                            {r.document_title}
                          </td>
                          <td className="px-4 py-3 text-[#6E675F] dark:text-[#A8A095]">
                            {[r.polytechnic, r.semester].filter(Boolean).join(' · ') || '—'}
                          </td>
                          <td className="px-5 py-3 text-right font-mono-tabular tabular-nums text-[#234E3E] dark:text-[#6EE7B7]">
                            {r.max_page_reached}/{r.page_count} ({pct}%)
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      ) : null}
    </main>
  );
}
