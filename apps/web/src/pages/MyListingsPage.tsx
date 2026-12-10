import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { formatPetAge, type PetStatus } from '@pawsconnect/shared';
import { Check, ChevronDown, ChevronUp, PlusCircle, X } from 'lucide-react';
import { ApprovedContactButtons } from '../components/ApprovedContactButtons';
import {
  api,
  ApiClientError,
  formatPetTypeLabel,
  resolvePhotoUrl,
  type MyPetItem,
} from '../lib/api';
import { useDocumentTitle } from '../lib/useDocumentTitle';

function PetRequestsPanel({
  pet,
  onChanged,
}: {
  pet: MyPetItem;
  onChanged: () => Promise<void>;
}): JSX.Element {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['pet-visit-requests', pet.id],
    queryFn: () => api.getPetVisitRequests(pet.id),
  });

  async function decide(
    requestId: string,
    action: 'approve' | 'decline',
  ): Promise<void> {
    setBusyId(requestId);
    setError(null);
    try {
      await api.decideVisitRequest(requestId, { action });
      await refetch();
      await onChanged();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Action failed.',
      );
    } finally {
      setBusyId(null);
    }
  }

  async function markAdoptedWithRequest(requestId?: string): Promise<void> {
    setBusyId(requestId ?? 'adopt');
    setError(null);
    try {
      await api.updatePetStatus(pet.id, {
        status: 'adopted',
        ...(requestId ? { adoptedRequestId: requestId } : {}),
      });
      await refetch();
      await onChanged();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Could not update status.',
      );
    } finally {
      setBusyId(null);
    }
  }

  if (isLoading) {
    return <p className="text-sm text-stone-500 pt-3">Loading requests...</p>;
  }

  const requests = data?.items ?? [];

  if (requests.length === 0) {
    return (
      <p className="text-sm text-stone-500 pt-3">
        No visit requests received yet.
      </p>
    );
  }

  return (
    <div className="pt-4 space-y-3 border-t border-stone-200 mt-4">
      {error && (
        <p role="alert" className="text-xs font-medium text-red-600">
          {error}
        </p>
      )}
      {requests.map((req) => (
        <div
          key={req.id}
          className="rounded-2xl bg-stone-50 border border-stone-200 p-4 space-y-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-semibold text-brand-ink">
                {req.requesterFirstName}
              </span>
              {req.requesterCity && (
                <span className="text-xs text-stone-500 ml-2">
                  {req.requesterCity}
                </span>
              )}
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                req.status === 'approved'
                  ? 'bg-green-100 text-green-800'
                  : req.status === 'pending'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-stone-200 text-stone-700'
              }`}
            >
              {req.status}
            </span>
          </div>

          <p className="text-xs text-stone-600">
            Home: <strong className="capitalize">{req.homeType.replace('_', ' ')}</strong> ·
            Experience:{' '}
            <strong className="capitalize">
              {req.experience.replace('_', ' ')}
            </strong>{' '}
            · Other pets:{' '}
            <strong>
              {req.hasOtherPets ? `Yes (${req.otherPetsNote})` : 'No'}
            </strong>
          </p>

          <p className="text-sm text-stone-800">{req.message}</p>

          {req.status === 'pending' && pet.status !== 'adopted' && (
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                disabled={busyId === req.id}
                onClick={() => decide(req.id, 'approve')}
                className="inline-flex items-center gap-1 rounded-full bg-brand-green hover:bg-green-600 text-white px-4 py-1.5 text-xs font-semibold"
              >
                <Check className="h-3.5 w-3.5" />
                Approve
              </button>
              <button
                type="button"
                disabled={busyId === req.id}
                onClick={() => decide(req.id, 'decline')}
                className="inline-flex items-center gap-1 rounded-full border border-stone-300 bg-white hover:bg-stone-100 px-4 py-1.5 text-xs font-semibold"
              >
                <X className="h-3.5 w-3.5" />
                Decline
              </button>
            </div>
          )}

          {req.status === 'approved' && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <ApprovedContactButtons requestId={req.id} />
              {pet.status !== 'adopted' && (
                <button
                  type="button"
                  disabled={busyId === req.id}
                  onClick={() => markAdoptedWithRequest(req.id)}
                  className="rounded-full bg-brand-blue text-white px-3.5 py-1.5 text-xs font-semibold"
                >
                  Adopted by {req.requesterFirstName}
                </button>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export function MyListingsPage(): JSX.Element {
  useDocumentTitle('My Listings | PawsConnect');
  const queryClient = useQueryClient();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['my-pets'],
    queryFn: () => api.getMyPets(),
  });

  async function refreshAll(): Promise<void> {
    await queryClient.invalidateQueries({ queryKey: ['my-pets'] });
    await queryClient.invalidateQueries({ queryKey: ['pets'] });
  }

  async function changeStatus(petId: string, status: PetStatus): Promise<void> {
    setError(null);
    try {
      await api.updatePetStatus(petId, { status });
      await refreshAll();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Status update failed.',
      );
    }
  }

  return (
    <main className="max-w-4xl mx-auto px-4 py-6 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">
            My Listings
          </h1>
          <p className="text-sm text-stone-600">
            Manage your pets and approve visit requests.
          </p>
        </div>

        <Link
          to="/list"
          className="inline-flex items-center gap-1.5 rounded-full bg-brand-green hover:bg-green-600 px-4 py-2 text-sm font-semibold text-white"
        >
          <PlusCircle className="h-4 w-4" />
          List a Pet
        </Link>
      </div>

      {error && (
        <div role="alert" className="mb-4 rounded-2xl bg-red-50 border border-red-200 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {isLoading && (
        <div className="space-y-4">
          <div className="h-32 rounded-2xl bg-stone-200 animate-pulse" />
          <div className="h-32 rounded-2xl bg-stone-200 animate-pulse" />
        </div>
      )}

      {data && data.items.length === 0 && (
        <div className="rounded-3xl bg-white border border-stone-200 p-10 text-center">
          <p className="font-display text-xl font-bold">No listings yet</p>
          <p className="mt-1 text-sm text-stone-600">
            Post a pet with photos in under 5 minutes.
          </p>
          <Link
            to="/list"
            className="mt-4 inline-flex rounded-full bg-brand-green px-6 py-2.5 text-sm font-semibold text-white"
          >
            List a Pet
          </Link>
        </div>
      )}

      <div className="space-y-4">
        {data?.items.map((pet) => {
          const isOpen = expandedId === pet.id;
          return (
            <div
              key={pet.id}
              className="rounded-3xl bg-white border border-stone-200 p-4 sm:p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="h-16 w-16 rounded-2xl overflow-hidden bg-stone-200 shrink-0">
                    {pet.firstPhotoUrl && (
                      <img
                        src={resolvePhotoUrl(pet.firstPhotoUrl) ?? pet.firstPhotoUrl}
                        alt={`${pet.name} — ${formatPetTypeLabel(pet.type)}`}
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/pets/${pet.id}`}
                        className="font-display text-xl font-bold hover:underline"
                      >
                        {pet.name}
                      </Link>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          pet.status === 'available'
                            ? 'bg-green-100 text-green-800'
                            : pet.status === 'reserved'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        {pet.status === 'adopted' ? 'Found a home' : pet.status}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-stone-600 capitalize">
                      {pet.type} · {formatPetAge(pet.ageMonths)} · {pet.city}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : pet.id)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 hover:bg-stone-200 px-3.5 py-1.5 text-xs font-semibold"
                  >
                    <span>
                      Requests ({pet.pendingRequestCount} pending)
                    </span>
                    {isOpen ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>

                  {pet.status !== 'adopted' && (
                    <>
                      <Link
                        to={`/pets/${pet.id}/edit`}
                        className="rounded-full border border-stone-300 px-3.5 py-1.5 text-xs font-semibold hover:bg-stone-50"
                      >
                        Edit
                      </Link>
                      {pet.status === 'reserved' ? (
                        <button
                          type="button"
                          onClick={() => changeStatus(pet.id, 'available')}
                          className="rounded-full border border-stone-300 px-3.5 py-1.5 text-xs font-semibold hover:bg-stone-50"
                        >
                          Make Available
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => changeStatus(pet.id, 'reserved')}
                          className="rounded-full border border-stone-300 px-3.5 py-1.5 text-xs font-semibold hover:bg-stone-50"
                        >
                          Mark Reserved
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => changeStatus(pet.id, 'adopted')}
                        className="rounded-full bg-brand-blue text-white px-3.5 py-1.5 text-xs font-semibold"
                      >
                        Mark Adopted
                      </button>
                      <button
                        type="button"
                        onClick={() => changeStatus(pet.id, 'removed')}
                        className="rounded-full border border-red-200 text-red-700 px-3.5 py-1.5 text-xs font-semibold hover:bg-red-50"
                      >
                        Remove
                      </button>
                    </>
                  )}
                </div>
              </div>

              {isOpen && <PetRequestsPanel pet={pet} onChanged={refreshAll} />}
            </div>
          );
        })}
      </div>
    </main>
  );
}
