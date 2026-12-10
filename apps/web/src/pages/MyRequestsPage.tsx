import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ApprovedContactButtons } from '../components/ApprovedContactButtons';
import {
  api,
  ApiClientError,
  formatPetTypeLabel,
  resolvePhotoUrl,
} from '../lib/api';
import { useDocumentTitle } from '../lib/useDocumentTitle';

export function MyRequestsPage(): JSX.Element {
  useDocumentTitle('My Visit Requests | PawsConnect');
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['my-visit-requests'],
    queryFn: () => api.getMyVisitRequests(),
  });

  async function cancelRequest(id: string): Promise<void> {
    setBusyId(id);
    setError(null);
    try {
      await api.decideVisitRequest(id, { action: 'cancel' });
      await queryClient.invalidateQueries({ queryKey: ['my-visit-requests'] });
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Could not cancel request.',
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <main className="max-w-3xl mx-auto px-4 py-6 sm:py-8">
      <h1 className="font-display text-2xl sm:text-3xl font-bold mb-1">
        My Visit Requests
      </h1>
      <p className="text-sm text-stone-600 mb-6">
        Once an owner approves your visit, their Call &amp; WhatsApp buttons
        appear here.
      </p>

      {error && (
        <div role="alert" className="mb-4 rounded-2xl bg-red-50 border border-red-200 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {isLoading && (
        <div className="space-y-4">
          <div className="h-28 rounded-2xl bg-stone-200 animate-pulse" />
          <div className="h-28 rounded-2xl bg-stone-200 animate-pulse" />
        </div>
      )}

      {data && data.items.length === 0 && (
        <div className="rounded-3xl bg-white border border-stone-200 p-10 text-center">
          <p className="font-display text-xl font-bold">
            No visit requests sent yet
          </p>
          <p className="mt-1 text-sm text-stone-600">
            Browse pets in Mangaluru and request a visit when you find a match.
          </p>
          <Link
            to="/browse"
            className="mt-4 inline-flex rounded-full bg-brand-ink px-6 py-2.5 text-sm font-semibold text-white"
          >
            Browse Pets
          </Link>
        </div>
      )}

      <div className="space-y-4">
        {data?.items.map((req) => (
          <div
            key={req.id}
            className="rounded-3xl bg-white border border-stone-200 p-4 sm:p-5 shadow-sm space-y-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-14 w-14 rounded-2xl overflow-hidden bg-stone-200 shrink-0">
                  {req.petFirstPhotoUrl && (
                    <img
                      src={resolvePhotoUrl(req.petFirstPhotoUrl) ?? req.petFirstPhotoUrl}
                      alt={`${req.petName} — ${formatPetTypeLabel(req.petType)}`}
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <div>
                  <Link
                    to={`/pets/${req.petId}`}
                    className="font-display text-lg font-bold hover:underline"
                  >
                    {req.petName}
                  </Link>
                  <p className="text-xs text-stone-600">
                    Listed by {req.ownerFirstName} ·{' '}
                    {req.petArea ? `${req.petArea}, ${req.petCity}` : req.petCity}
                  </p>
                </div>
              </div>

              <span
                className={`rounded-full px-3 py-0.5 text-xs font-semibold capitalize ${
                  req.status === 'approved'
                    ? 'bg-green-100 text-green-800'
                    : req.status === 'pending'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-stone-200 text-stone-700'
                }`}
              >
                {req.status === 'declined'
                  ? 'Not selected this time'
                  : req.status}
              </span>
            </div>

            <p className="text-sm text-stone-700">{req.message}</p>

            {req.status === 'pending' && (
              <button
                type="button"
                disabled={busyId === req.id}
                onClick={() => cancelRequest(req.id)}
                className="rounded-full border border-stone-300 px-4 py-1.5 text-xs font-semibold hover:bg-stone-50"
              >
                {busyId === req.id ? 'Cancelling...' : 'Cancel request'}
              </button>
            )}

            {req.status === 'approved' && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <ApprovedContactButtons requestId={req.id} />
                <Link
                  to="/safety"
                  className="text-xs font-semibold text-brand-blue hover:underline"
                >
                  Safety checklist
                </Link>
              </div>
            )}
          </div>
        ))}
      </div>
    </main>
  );
}
