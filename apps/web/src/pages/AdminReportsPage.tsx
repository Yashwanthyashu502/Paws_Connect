import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  REPORT_REASON_LABELS,
  type AdminReportAction,
  type ReportReason,
} from '@pawsconnect/shared';
import { AlertTriangle, Ban, CheckCircle, Trash2 } from 'lucide-react';
import { api, ApiClientError, formatPetTypeLabel } from '../lib/api';
import { useDocumentTitle } from '../lib/useDocumentTitle';

export function AdminReportsPage(): JSX.Element {
  useDocumentTitle('Admin Moderation | PawsConnect');
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-reports'],
    queryFn: () => api.getAdminReports(),
  });

  async function act(reportId: string, action: AdminReportAction): Promise<void> {
    setBusyId(reportId);
    setError(null);
    try {
      await api.resolveAdminReport(reportId, action);
      await queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
      await queryClient.invalidateQueries({ queryKey: ['pets'] });
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Admin action failed.',
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <main className="max-w-4xl mx-auto px-4 py-6 sm:py-8 space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold">
          Admin Moderation &amp; Metrics
        </h1>
        <p className="text-sm text-stone-600">
          Selling / asking for money reports are prioritized at the top.
        </p>
      </div>

      {data && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="rounded-2xl bg-white border border-stone-200 p-3.5">
            <p className="text-xs text-stone-500">Active Listings</p>
            <p className="text-2xl font-bold mt-1">
              {data.metrics.activeListings}
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-stone-200 p-3.5">
            <p className="text-xs text-stone-500">Visit Requests</p>
            <p className="text-2xl font-bold mt-1">
              {data.metrics.visitRequestsTotal}
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-stone-200 p-3.5">
            <p className="text-xs text-stone-500">Approved Visits</p>
            <p className="text-2xl font-bold mt-1">
              {data.metrics.visitRequestsApproved}
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-stone-200 p-3.5">
            <p className="text-xs text-stone-500">Pets Adopted</p>
            <p className="text-2xl font-bold mt-1 text-brand-green">
              {data.metrics.petsAdopted}
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-stone-200 p-3.5">
            <p className="text-xs text-stone-500">Open Reports</p>
            <p className="text-2xl font-bold mt-1 text-red-600">
              {data.metrics.openReports}
            </p>
          </div>
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-2xl bg-red-50 border border-red-200 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {isLoading && (
        <div className="h-40 rounded-2xl bg-stone-200 animate-pulse" />
      )}

      {data && data.reports.length === 0 && (
        <div className="rounded-3xl bg-white border border-stone-200 p-10 text-center">
          <p className="font-display text-xl font-bold">All caught up</p>
          <p className="mt-1 text-sm text-stone-600">
            No open reports waiting for review.
          </p>
        </div>
      )}

      <div className="space-y-4">
        {data?.reports.map((report) => (
          <div
            key={report.id}
            className="rounded-3xl bg-white border border-stone-200 p-5 shadow-sm space-y-3"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  {report.reason === 'selling_money' && (
                    <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" />
                  )}
                  <span className="font-semibold text-red-700 text-sm">
                    {REPORT_REASON_LABELS[report.reason as ReportReason] ??
                      report.reason}
                  </span>
                </div>
                <p className="mt-1 text-sm">
                  Listing:{' '}
                  <Link
                    to={`/pets/${report.petId}`}
                    className="font-bold underline"
                  >
                    {report.petName}
                  </Link>{' '}
                  ({formatPetTypeLabel(report.petType)}, {report.petCity}) · Owner:{' '}
                  <strong>{report.ownerFirstName}</strong> · Reported by{' '}
                  {report.reporterFirstName}
                </p>
                <p className="text-xs text-stone-500 mt-0.5">
                  Current status: <strong>{report.petStatus}</strong>
                  {report.petRemovedReason
                    ? ` (${report.petRemovedReason})`
                    : ''}
                </p>
              </div>
            </div>

            {report.details && (
              <p className="text-sm text-stone-700 bg-stone-50 rounded-xl p-3 border border-stone-200">
                {report.details}
              </p>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                disabled={busyId === report.id}
                onClick={() => act(report.id, 'dismiss')}
                className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 px-4 py-1.5 text-xs font-semibold hover:bg-stone-50"
              >
                <CheckCircle className="h-3.5 w-3.5 text-brand-green" />
                Dismiss Reports
              </button>
              <button
                type="button"
                disabled={busyId === report.id}
                onClick={() => act(report.id, 'remove_listing')}
                className="inline-flex items-center gap-1.5 rounded-full bg-amber-600 text-white px-4 py-1.5 text-xs font-semibold"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove Listing
              </button>
              <button
                type="button"
                disabled={busyId === report.id}
                onClick={() => act(report.id, 'block_user')}
                className="inline-flex items-center gap-1.5 rounded-full bg-red-600 text-white px-4 py-1.5 text-xs font-semibold"
              >
                <Ban className="h-3.5 w-3.5" />
                Block User
              </button>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
