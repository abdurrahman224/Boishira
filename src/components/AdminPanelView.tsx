import { useCallback, useEffect, useState } from 'react';
import { Check, Eye, Loader2, RefreshCw, ShieldCheck, Trash2, X } from 'lucide-react';
import { COPY } from '../i18n';
import { apiFetchJson, authFetch } from '../utils/api';
import type { AdminDashboardData, LangCode, PdfDocumentRecord } from '../types';

interface AdminPanelViewProps {
  lang: LangCode;
  onOpenDocument: (doc: PdfDocumentRecord) => void;
  onCatalogMutated: () => void;
}

type AdminTab = 'approvals' | 'users' | 'authors' | 'books';

export function AdminPanelView({
  lang,
  onOpenDocument,
  onCatalogMutated,
}: AdminPanelViewProps) {
  const t = COPY[lang];
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<AdminTab>('approvals');
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [busyDocId, setBusyDocId] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetchJson<AdminDashboardData & { error?: string }>(
        '/api/admin/dashboard'
      );
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const handleReview = async (docId: string, action: 'approve' | 'reject', reason = '') => {
    setBusyDocId(docId);
    setError('');
    try {
      await apiFetchJson<{ document: PdfDocumentRecord; error?: string }>(
        `/api/admin/documents/${docId}/review`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action, reason }),
        }
      );
      setRejectingId(null);
      setRejectReason('');
      await loadDashboard();
      onCatalogMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Review failed.');
    } finally {
      setBusyDocId(null);
    }
  };

  const handleDeleteBook = async (doc: PdfDocumentRecord) => {
    setBusyDocId(doc.id);
    setError('');
    try {
      const res = await authFetch(`/api/documents/${doc.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || 'Could not delete document.');
      }
      await loadDashboard();
      onCatalogMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setBusyDocId(null);
    }
  };

  const tabs: Array<{ key: AdminTab; label: string; count?: number }> = [
    { key: 'approvals', label: t.adminTabApprovals, count: data?.pendingBooks.length },
    { key: 'users', label: t.adminTabUsers, count: data?.users.length },
    { key: 'authors', label: t.adminTabAuthors, count: data?.authors.length },
    { key: 'books', label: t.adminTabAllBooks, count: data?.allBooks.length },
  ];

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-col gap-4 border-b border-[#E5DFD3] pb-6 sm:flex-row sm:items-end sm:justify-between dark:border-[#2E2A24]">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#234E3E] dark:text-[#6EE7B7]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{t.roleAdminLabel}</span>
          </div>
          <h1 className="font-reader-serif mt-1 text-2xl font-semibold text-[#1E1B18] dark:text-[#EFECE6]">
            {t.adminPanelTitle}
          </h1>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#6E675F] dark:text-[#A8A095]">
            {t.adminPanelSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadDashboard()}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E5DFD3] bg-[#FCFBF8] px-3.5 text-xs font-medium text-[#1E1B18] hover:bg-[#EFECE4] dark:border-[#2E2A24] dark:bg-[#1C1A17] dark:text-[#EFECE6] cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>{t.reanalyze}</span>
        </button>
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
        <div className="mt-6 space-y-6">
          {/* 6 KPI Metrics */}
          <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: t.adminMetricUsers, value: data.metrics.totalUsers },
              { label: t.adminMetricAuthors, value: data.metrics.totalAuthors },
              { label: t.adminMetricPending, value: data.metrics.pendingApprovals },
              { label: t.adminMetricReaders, value: data.metrics.activeReaders },
              { label: t.adminMetricTotalBooks, value: data.metrics.totalDocuments },
              { label: t.adminMetricPublicUserBooks, value: data.metrics.publicUserBooks },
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

          {/* Section Switcher */}
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#EBE6DC] p-1 w-fit dark:bg-[#23201B]">
            {tabs.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#FCFBF8] text-[#1E1B18] shadow-xs dark:bg-[#322E27] dark:text-[#EFECE6]'
                      : 'text-[#6E675F] hover:text-[#1E1B18] dark:text-[#A8A095]'
                  }`}
                >
                  {tab.label}
                  {typeof tab.count === 'number' ? ` (${tab.count})` : ''}
                </button>
              );
            })}
          </div>

          {/* Tab 1: Pending Author Approvals */}
          {activeTab === 'approvals' && (
            <section className="rounded-xl border border-[#E5DFD3] bg-[#FCFBF8] dark:border-[#2E2A24] dark:bg-[#1C1A17]">
              {data.pendingBooks.length === 0 ? (
                <p className="px-6 py-12 text-center text-xs text-[#6E675F] dark:text-[#A8A095]">
                  {t.adminNoPendingBooks}
                </p>
              ) : (
                <div className="divide-y divide-[#E5DFD3] dark:divide-[#2E2A24]">
                  {data.pendingBooks.map((book) => {
                    const isRejecting = rejectingId === book.id;
                    const busy = busyDocId === book.id;
                    return (
                      <div
                        key={book.id}
                        className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <h3 className="font-reader-serif text-base font-semibold text-[#1E1B18] dark:text-[#EFECE6]">
                            {book.title}
                          </h3>
                          <p className="mt-0.5 text-xs text-[#6E675F] dark:text-[#A8A095]">
                            {book.author} · {book.category} · {book.page_count} {t.pagesLabel}
                            {book.semester ? ` · ${book.semester}` : ''}
                            {book.batch ? ` · ${book.batch}` : ''}
                            {book.polytechnic ? ` · ${book.polytechnic}` : ''}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => onOpenDocument(book)}
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5DFD3] bg-white px-3 text-xs font-medium text-[#1E1B18] hover:bg-[#EFECE4] dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6] cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>{t.adminInspectPdf}</span>
                          </button>

                          {isRejecting ? (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <input
                                type="text"
                                value={rejectReason}
                                onChange={(e) => setRejectReason(e.target.value)}
                                placeholder={t.adminRejectReasonPrompt}
                                className="h-8 w-52 rounded-lg border border-[#E5DFD3] bg-white px-2.5 text-xs text-[#1E1B18] focus:border-[#234E3E] focus:outline-none dark:border-[#2E2A24] dark:bg-[#151310] dark:text-[#EFECE6]"
                              />
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleReview(book.id, 'reject', rejectReason)}
                                className="h-8 rounded-lg bg-red-600 px-3 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50 cursor-pointer"
                              >
                                {t.adminRejectBtn}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setRejectingId(null);
                                  setRejectReason('');
                                }}
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6E675F] hover:bg-[#EFECE4] cursor-pointer"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : (
                            <>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleReview(book.id, 'approve')}
                                className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#234E3E] px-3.5 text-xs font-semibold text-[#FCFBF8] hover:bg-[#1B3D30] disabled:opacity-50 cursor-pointer"
                              >
                                <Check className="h-3.5 w-3.5" />
                                <span>{t.adminApproveBtn}</span>
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => {
                                  setRejectingId(book.id);
                                  setRejectReason('');
                                }}
                                className="inline-flex h-8 items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300 cursor-pointer"
                              >
                                <X className="h-3.5 w-3.5" />
                                <span>{t.adminRejectBtn}</span>
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* Tab 2: Users & Study Progress */}
          {activeTab === 'users' && (
            <div className="space-y-6">
              <section className="overflow-hidden rounded-xl border border-[#E5DFD3] bg-[#FCFBF8] dark:border-[#2E2A24] dark:bg-[#1C1A17]">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E5DFD3] text-[11px] font-semibold text-[#6E675F] dark:border-[#2E2A24] dark:text-[#A8A095]">
                        <th className="px-5 py-3">{t.fullNameLabel}</th>
                        <th className="px-4 py-3">{t.polytechnicLabel}</th>
                        <th className="px-4 py-3">{t.semesterLabel} / {t.batchLabel}</th>
                        <th className="px-4 py-3 text-right">{lang === 'bn' ? 'পঠিত বই' : 'Books Read'}</th>
                        <th className="px-4 py-3 text-right">{lang === 'bn' ? 'পঠিত পৃষ্ঠা' : 'Pages Read'}</th>
                        <th className="px-5 py-3 text-right">{lang === 'bn' ? 'আপলোড' : 'Uploads'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5DFD3] dark:divide-[#2E2A24]">
                      {data.users.map((u) => (
                        <tr key={u.id}>
                          <td className="px-5 py-3">
                            <div className="font-semibold text-[#1E1B18] dark:text-[#EFECE6]">{u.name}</div>
                            <div className="font-mono-tabular text-[11px] text-[#6E675F] dark:text-[#A8A095]">
                              {u.email}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-[#6E675F] dark:text-[#A8A095]">
                            {[u.polytechnic, u.department].filter(Boolean).join(' · ') || '—'}
                          </td>
                          <td className="px-4 py-3 text-[#6E675F] dark:text-[#A8A095]">
                            {[u.semester, u.batch].filter(Boolean).join(' · ') || '—'}
                          </td>
                          <td className="px-4 py-3 text-right font-mono-tabular tabular-nums text-[#1E1B18] dark:text-[#EFECE6]">
                            {u.books_read_count}
                          </td>
                          <td className="px-4 py-3 text-right font-mono-tabular tabular-nums text-[#234E3E] dark:text-[#6EE7B7]">
                            {u.pages_read_total}
                          </td>
                          <td className="px-5 py-3 text-right font-mono-tabular tabular-nums text-[#1E1B18] dark:text-[#EFECE6]">
                            {u.uploaded_books_count}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {data.recentActivity.length > 0 && (
                <section className="overflow-hidden rounded-xl border border-[#E5DFD3] bg-[#FCFBF8] dark:border-[#2E2A24] dark:bg-[#1C1A17]">
                  <div className="border-b border-[#E5DFD3] px-5 py-3 dark:border-[#2E2A24]">
                    <h2 className="text-xs font-semibold tracking-wide text-[#6E675F] uppercase dark:text-[#A8A095]">
                      {t.adminRecentStudyTitle}
                    </h2>
                  </div>
                  <div className="divide-y divide-[#E5DFD3] dark:divide-[#2E2A24]">
                    {data.recentActivity.map((act, i) => (
                      <div
                        key={`${act.document_id}-${i}`}
                        className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-xs"
                      >
                        <div>
                          <span className="font-semibold text-[#1E1B18] dark:text-[#EFECE6]">
                            {act.reader_name}
                          </span>{' '}
                          <span className="text-[#6E675F] dark:text-[#A8A095]">
                            — {act.document_title}
                          </span>
                        </div>
                        <div className="font-mono-tabular text-[#234E3E] tabular-nums dark:text-[#6EE7B7]">
                          {t.pageWord} {act.last_page}/{act.page_count}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* Tab 3: Authors Overview */}
          {activeTab === 'authors' && (
            <section className="overflow-hidden rounded-xl border border-[#E5DFD3] bg-[#FCFBF8] dark:border-[#2E2A24] dark:bg-[#1C1A17]">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[740px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E5DFD3] text-[11px] font-semibold text-[#6E675F] dark:border-[#2E2A24] dark:text-[#A8A095]">
                      <th className="px-5 py-3">{t.roleAuthorLabel}</th>
                      <th className="px-4 py-3 text-right">{t.authorTotalBooks}</th>
                      <th className="px-4 py-3 text-right">{t.authorApprovedBooks}</th>
                      <th className="px-4 py-3 text-right">{t.authorPendingBooks}</th>
                      <th className="px-4 py-3 text-right">{t.authorTotalReaders}</th>
                      <th className="px-5 py-3 text-right">{t.authorTotalOpens}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5DFD3] dark:divide-[#2E2A24]">
                    {data.authors.map((a) => (
                      <tr key={a.id}>
                        <td className="px-5 py-3.5">
                          <div className="font-semibold text-[#1E1B18] dark:text-[#EFECE6]">{a.name}</div>
                          <div className="font-mono-tabular text-[11px] text-[#6E675F] dark:text-[#A8A095]">
                            {a.email}
                            {a.bio ? ` · ${a.bio}` : ''}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono-tabular tabular-nums">{a.total_books}</td>
                        <td className="px-4 py-3.5 text-right font-mono-tabular tabular-nums text-[#234E3E] dark:text-[#6EE7B7]">
                          {a.approved_books}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono-tabular tabular-nums text-[#B45309] dark:text-amber-400">
                          {a.pending_books}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono-tabular tabular-nums">{a.total_readers}</td>
                        <td className="px-5 py-3.5 text-right font-mono-tabular tabular-nums">{a.total_opens}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Tab 4: All Books */}
          {activeTab === 'books' && (
            <section className="overflow-hidden rounded-xl border border-[#E5DFD3] bg-[#FCFBF8] dark:border-[#2E2A24] dark:bg-[#1C1A17]">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E5DFD3] text-[11px] font-semibold text-[#6E675F] dark:border-[#2E2A24] dark:text-[#A8A095]">
                      <th className="px-5 py-3">{t.bookNameLabel}</th>
                      <th className="px-4 py-3">{lang === 'bn' ? 'দাতা / রোল' : 'Owner / Role'}</th>
                      <th className="px-4 py-3">{lang === 'bn' ? 'দৃশ্যমানতা' : 'Visibility / Status'}</th>
                      <th className="px-4 py-3 text-right">{t.authorTotalReaders}</th>
                      <th className="px-5 py-3 text-right">{lang === 'bn' ? 'অ্যাকশন' : 'Actions'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5DFD3] dark:divide-[#2E2A24]">
                    {data.allBooks.map((book) => (
                      <tr key={book.id}>
                        <td className="px-5 py-3.5">
                          <div className="font-reader-serif text-sm font-semibold text-[#1E1B18] dark:text-[#EFECE6]">
                            {book.title}
                          </div>
                          <div className="font-mono-tabular text-[11px] text-[#6E675F] dark:text-[#A8A095]">
                            {book.page_count} {t.pagesLabel}
                            {book.semester ? ` · ${book.semester}` : ''}
                            {book.batch ? ` · ${book.batch}` : ''}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-[#6E675F] dark:text-[#A8A095]">
                          {book.author} · {book.owner_role}
                        </td>
                        <td className="px-4 py-3.5 text-[#6E675F] dark:text-[#A8A095]">
                          {book.visibility} · {book.approval_status}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono-tabular tabular-nums">
                          {book.unique_readers ?? 0}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onOpenDocument(book)}
                              className="inline-flex h-7 items-center gap-1 rounded-md border border-[#E5DFD3] px-2.5 text-[11px] font-medium text-[#1E1B18] hover:bg-[#EFECE4] dark:border-[#2E2A24] dark:text-[#EFECE6] cursor-pointer"
                            >
                              <Eye className="h-3 w-3" />
                            </button>
                            {book.approval_status !== 'approved' && (
                              <button
                                type="button"
                                disabled={busyDocId === book.id}
                                onClick={() => void handleReview(book.id, 'approve')}
                                className="h-7 rounded-md bg-[#234E3E] px-2.5 text-[11px] font-semibold text-white hover:bg-[#1B3D30] cursor-pointer"
                              >
                                {t.adminApproveBtn}
                              </button>
                            )}
                            {book.source_type !== 'library' && (
                              <button
                                type="button"
                                disabled={busyDocId === book.id}
                                onClick={() => void handleDeleteBook(book)}
                                aria-label={t.deletePdf}
                                className="flex h-7 w-7 items-center justify-center rounded-md text-[#8A8277] hover:bg-red-50 hover:text-red-700 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      ) : null}
    </main>
  );
}
