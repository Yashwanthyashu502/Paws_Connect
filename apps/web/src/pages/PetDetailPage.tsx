import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  CreateReportSchema,
  CreateVisitRequestSchema,
  REPORT_REASONS,
  REPORT_REASON_LABELS,
  TEMPERAMENT_LABELS,
  formatPetAge,
  type HomeType,
  type PetExperience,
  type ReportReason,
  type TemperamentTag,
} from '@pawsconnect/shared';
import {
  ArrowLeft,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Flag,
  MapPin,
  PawPrint,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import {
  api,
  ApiClientError,
  formatPetTypeLabel,
  resolvePhotoUrl,
} from '../lib/api';
import { useAuth } from '../lib/auth';
import { useDocumentTitle } from '../lib/useDocumentTitle';

export function PetDetailPage(): JSX.Element {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const [photoIndex, setPhotoIndex] = useState(0);
  const [imgErrorIndex, setImgErrorIndex] = useState<number | null>(null);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  const [showRequestModal, setShowRequestModal] = useState(false);
  const [homeType, setHomeType] = useState<HomeType>('apartment');
  const [hasOtherPets, setHasOtherPets] = useState(false);
  const [otherPetsNote, setOtherPetsNote] = useState('');
  const [experience, setExperience] = useState<PetExperience>('some');
  const [message, setMessage] = useState('');
  const [requestError, setRequestError] = useState<string | null>(null);
  const [requestSuccess, setRequestSuccess] = useState(false);
  const [submittingRequest, setSubmittingRequest] = useState(false);

  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] =
    useState<ReportReason>('selling_money');
  const [reportDetails, setReportDetails] = useState('');
  const [reportError, setReportError] = useState<string | null>(null);
  const [reportMessage, setReportMessage] = useState<string | null>(null);
  const [submittingReport, setSubmittingReport] = useState(false);

  const { data: pet, isLoading, isError } = useQuery({
    queryKey: ['pet', id],
    queryFn: () => api.getPet(id!),
    enabled: Boolean(id),
  });

  const pageTitle = pet
    ? `${pet.name}, ${pet.breed || formatPetTypeLabel(pet.type)} for adoption | PawsConnect`
    : 'Pet Details | PawsConnect';
  useDocumentTitle(pageTitle);

  if (isLoading) {
    return (
      <main className="max-w-5xl mx-auto px-4 py-8">
        <div className="h-96 rounded-3xl bg-stone-200 animate-pulse" />
      </main>
    );
  }

  if (isError || !pet) {
    return (
      <main className="max-w-xl mx-auto px-4 py-12 text-center">
        <h1 className="font-display text-2xl font-bold">Pet not found</h1>
        <p className="mt-2 text-stone-600">
          This listing may have been adopted or removed.
        </p>
        <Link
          to="/browse"
          className="mt-5 inline-flex rounded-full bg-stone-900 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Back to Browse
        </Link>
      </main>
    );
  }

  const photos = pet.photos;
  const activePhoto = photos[photoIndex] ?? photos[0];
  const activePhotoUrl = resolvePhotoUrl(activePhoto?.url);
  const typeLabel = formatPetTypeLabel(pet.type);
  const statusLabel =
    pet.status.charAt(0).toUpperCase() + pet.status.slice(1).toLowerCase();
  const listedLabel =
    pet.listedDaysAgo === 0
      ? 'Listed today'
      : pet.listedDaysAgo === 1
        ? 'Listed 1 day ago'
        : `Listed ${pet.listedDaysAgo} days ago`;

  async function handleShare(): Promise<void> {
    if (!pet) return;
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${pet.name}, ${pet.breed || typeLabel} for adoption | PawsConnect`,
          text: `${pet.name} (${formatPetAge(pet.ageMonths)}) is looking for a home in ${pet.city}.`,
          url,
        });
        return;
      } catch {
        // Fall through to clipboard
      }
    }
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(url).catch(() => undefined);
      setShareFeedback('Link copied!');
      setTimeout(() => setShareFeedback(null), 2500);
    }
  }

  function openVisitRequest(): void {
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(`/pets/${pet!.id}`)}`);
      return;
    }
    setRequestError(null);
    setShowRequestModal(true);
  }

  function openReport(): void {
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(`/pets/${pet!.id}`)}`);
      return;
    }
    setReportError(null);
    setShowReportModal(true);
  }

  async function handleSubmitVisitRequest(e: FormEvent): Promise<void> {
    e.preventDefault();
    if (!pet) return;
    setRequestError(null);

    const parsed = CreateVisitRequestSchema.safeParse({
      homeType,
      hasOtherPets,
      otherPetsNote: hasOtherPets ? otherPetsNote : undefined,
      experience,
      message,
    });
    if (!parsed.success) {
      setRequestError(
        parsed.error.issues[0]?.message ?? 'Please check your visit request.',
      );
      return;
    }

    setSubmittingRequest(true);
    try {
      await api.createVisitRequest(pet.id, parsed.data);
      setRequestSuccess(true);
      setShowRequestModal(false);
      await queryClient.invalidateQueries({ queryKey: ['pet', pet.id] });
      await queryClient.invalidateQueries({ queryKey: ['my-visit-requests'] });
    } catch (err) {
      setRequestError(
        err instanceof ApiClientError
          ? err.message
          : 'Could not submit visit request.',
      );
    } finally {
      setSubmittingRequest(false);
    }
  }

  async function handleSubmitReport(e: FormEvent): Promise<void> {
    e.preventDefault();
    if (!pet) return;
    setReportError(null);

    const parsed = CreateReportSchema.safeParse({
      reason: reportReason,
      details: reportDetails,
    });
    if (!parsed.success) {
      setReportError(
        parsed.error.issues[0]?.message ?? 'Please check your report details.',
      );
      return;
    }

    setSubmittingReport(true);
    try {
      const res = await api.reportPet(pet.id, parsed.data);
      setShowReportModal(false);
      setReportMessage(
        res.autoHidden
          ? 'Thank you. This listing received multiple reports and has been hidden for admin review.'
          : 'Report submitted. Our team will review this listing.',
      );
    } catch (err) {
      setReportError(
        err instanceof ApiClientError ? err.message : 'Could not submit report.',
      );
    } finally {
      setSubmittingReport(false);
    }
  }

  return (
    <main className="max-w-5xl mx-auto px-4 py-6 sm:py-8">
      <div className="flex items-center justify-between gap-3 mb-5">
        <Link
          to="/browse"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-stone-700 hover:text-stone-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Browse
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-4 py-1.5 text-xs font-semibold text-stone-800 hover:bg-stone-50"
          >
            <Share2 className="h-3.5 w-3.5" />
            {shareFeedback ?? 'Share'}
          </button>
          <button
            type="button"
            onClick={openReport}
            className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-white px-4 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
          >
            <Flag className="h-3.5 w-3.5" />
            Report
          </button>
        </div>
      </div>

      {reportMessage && (
        <div className="mb-5 rounded-2xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900">
          {reportMessage}
        </div>
      )}

      {requestSuccess && (
        <div className="mb-5 rounded-2xl bg-green-50 border border-green-200 p-4 text-sm text-green-900 flex flex-wrap items-center justify-between gap-2">
          <span>
            Visit request sent! You&apos;ll see {pet.ownerFirstName}&apos;s
            phone &amp; WhatsApp once approved.
          </span>
          <Link to="/my-requests" className="font-semibold underline">
            View My Requests
          </Link>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left column: Photo Gallery */}
        <div className="lg:col-span-6 space-y-3">
          <div className="relative aspect-[4/3] rounded-3xl overflow-hidden bg-stone-200 border border-stone-200 shadow-sm">
            {activePhotoUrl && imgErrorIndex !== photoIndex ? (
              <img
                src={activePhotoUrl}
                alt={`${pet.name} — ${typeLabel}`}
                onError={() => setImgErrorIndex(photoIndex)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="h-full w-full flex flex-col items-center justify-center gap-2 text-stone-400 bg-stone-100">
                <PawPrint className="h-14 w-14" />
                <span className="text-sm font-medium text-stone-500">
                  Photo unavailable
                </span>
              </div>
            )}

            <span
              className={`absolute top-3 left-3 rounded-full px-3 py-1 text-xs font-bold shadow ${
                pet.status === 'available'
                  ? 'bg-[#22C55E] text-white'
                  : 'bg-[#FACC15] text-stone-900'
              }`}
            >
              {statusLabel}
            </span>

            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous photo"
                  onClick={() => {
                    setImgErrorIndex(null);
                    setPhotoIndex((i) => (i - 1 + photos.length) % photos.length);
                  }}
                  className="absolute left-3 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full bg-black/55 text-white flex items-center justify-center hover:bg-black/75"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  aria-label="Next photo"
                  onClick={() => {
                    setImgErrorIndex(null);
                    setPhotoIndex((i) => (i + 1) % photos.length);
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full bg-black/55 text-white flex items-center justify-center hover:bg-black/75"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
          </div>

          {photos.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {photos.map((photo, idx) => {
                const thumbUrl = resolvePhotoUrl(photo.url);
                return (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => {
                      setImgErrorIndex(null);
                      setPhotoIndex(idx);
                    }}
                    className={`h-16 w-20 shrink-0 rounded-xl overflow-hidden border-2 bg-stone-100 ${
                      idx === photoIndex
                        ? 'border-stone-900'
                        : 'border-transparent opacity-65 hover:opacity-100'
                    }`}
                  >
                    {thumbUrl && (
                      <img
                        src={thumbUrl}
                        alt={`${pet.name} thumbnail ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right column: Details & Actions */}
        <div className="lg:col-span-6 rounded-3xl bg-white border border-stone-200 p-6 sm:p-7 shadow-sm space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-stone-900">
                {pet.name}
              </h1>
              <p className="mt-1 text-stone-700 font-semibold">
                {formatPetAge(pet.ageMonths)} · {typeLabel}
                {pet.breed ? ` (${pet.breed})` : ''}
              </p>
              <p className="mt-1.5 flex items-center gap-1.5 text-sm text-stone-600">
                <MapPin className="h-4 w-4 text-[#F97316] shrink-0" />
                <span>{pet.area ? `${pet.area}, ${pet.city}` : pet.city}</span>
                <span className="text-stone-400">·</span>
                <span>{listedLabel}</span>
              </p>
            </div>

            <div className="rounded-2xl bg-stone-50 border border-stone-200 px-4 py-2 text-sm">
              <span className="text-stone-500 block text-xs">Listed by</span>
              <span className="font-bold text-stone-900">
                {pet.ownerFirstName}
              </span>
            </div>
          </div>

          <dl className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl bg-stone-50 border border-stone-200 p-3">
              <dt className="text-xs text-stone-500">Gender</dt>
              <dd className="mt-0.5 font-bold capitalize text-stone-900">
                {pet.gender}
              </dd>
            </div>
            <div className="rounded-2xl bg-stone-50 border border-stone-200 p-3">
              <dt className="text-xs text-stone-500">Vaccinated</dt>
              <dd className="mt-0.5 font-bold capitalize text-stone-900">
                {pet.vaccinated}
              </dd>
            </div>
            <div className="rounded-2xl bg-stone-50 border border-stone-200 p-3">
              <dt className="text-xs text-stone-500">Neutered</dt>
              <dd className="mt-0.5 font-bold capitalize text-stone-900">
                {pet.neutered}
              </dd>
            </div>
          </dl>

          {pet.temperament.length > 0 && (
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
                Temperament
              </h2>
              <div className="flex flex-wrap gap-2">
                {pet.temperament.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-semibold text-amber-900"
                  >
                    {TEMPERAMENT_LABELS[tag as TemperamentTag] ?? tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">
              Reason for rehoming
            </h2>
            <p className="text-stone-800 leading-relaxed whitespace-pre-line">
              {pet.reason}
            </p>
          </div>

          <div className="rounded-2xl bg-stone-50 border border-stone-200 p-4 flex items-center justify-between gap-3 text-xs sm:text-sm">
            <div className="flex items-center gap-2 text-stone-700">
              <ShieldCheck className="h-5 w-5 text-[#22C55E] shrink-0" />
              <span>
                Free adoption only. Phone numbers are shared only after a visit
                request is approved.
              </span>
            </div>
            <Link
              to="/safety"
              className="font-bold text-[#2589FF] hover:underline shrink-0"
            >
              Safety guide
            </Link>
          </div>

          {!pet.isOwner ? (
            pet.hasPendingRequest ? (
              <Link
                to="/my-requests"
                className="w-full inline-flex items-center justify-center rounded-full bg-stone-200 text-stone-800 py-3.5 font-bold text-sm"
              >
                Visit Request Pending — View Status
              </Link>
            ) : pet.status === 'available' ? (
              <button
                type="button"
                onClick={openVisitRequest}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#22C55E] hover:bg-green-600 text-white py-3.5 text-base font-bold shadow-sm transition-colors"
              >
                <CalendarCheck className="h-5 w-5" />
                Request a visit
              </button>
            ) : (
              <div className="rounded-full bg-amber-100 text-amber-900 py-3 text-center text-sm font-bold">
                This pet is currently {pet.status}
              </div>
            )
          ) : (
            <div className="flex flex-wrap gap-3">
              <Link
                to={`/pets/${pet.id}/edit`}
                className="flex-1 text-center rounded-full border border-stone-300 py-3 text-sm font-semibold hover:bg-stone-50"
              >
                Edit Listing
              </Link>
              <Link
                to="/my-listings"
                className="flex-1 text-center rounded-full bg-stone-900 text-white py-3 text-sm font-semibold hover:bg-stone-800"
              >
                Manage Requests
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Visit Request Modal */}
      {showRequestModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="visit-modal-title"
          className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <form
            onSubmit={handleSubmitVisitRequest}
            className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-white p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2
                id="visit-modal-title"
                className="font-display text-xl font-bold"
              >
                Request a visit with {pet.name}
              </h2>
              <button
                type="button"
                onClick={() => setShowRequestModal(false)}
                className="text-sm text-stone-500 hover:text-stone-900"
              >
                Close
              </button>
            </div>

            <div>
              <label
                htmlFor="req-home-type"
                className="block text-sm font-medium text-stone-700 mb-1"
              >
                Home type
              </label>
              <select
                id="req-home-type"
                value={homeType}
                onChange={(e) => setHomeType(e.target.value as HomeType)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 bg-white"
              >
                <option value="apartment">Apartment</option>
                <option value="independent_house">Independent house</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <span className="block text-sm font-medium text-stone-700 mb-1">
                Do you have other pets at home?
              </span>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setHasOtherPets(false)}
                  className={`flex-1 rounded-xl border py-2 text-sm font-semibold ${
                    !hasOtherPets
                      ? 'border-stone-900 bg-stone-900 text-white'
                      : 'border-stone-300'
                  }`}
                >
                  No
                </button>
                <button
                  type="button"
                  onClick={() => setHasOtherPets(true)}
                  className={`flex-1 rounded-xl border py-2 text-sm font-semibold ${
                    hasOtherPets
                      ? 'border-stone-900 bg-stone-900 text-white'
                      : 'border-stone-300'
                  }`}
                >
                  Yes
                </button>
              </div>
            </div>

            {hasOtherPets && (
              <div>
                <label
                  htmlFor="req-other-pets"
                  className="block text-sm font-medium text-stone-700 mb-1"
                >
                  Which other pets do you have?
                </label>
                <input
                  id="req-other-pets"
                  type="text"
                  maxLength={100}
                  placeholder="e.g. 1 vaccinated Indie dog (2 yrs)"
                  value={otherPetsNote}
                  onChange={(e) => setOtherPetsNote(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2"
                  required
                />
              </div>
            )}

            <div>
              <label
                htmlFor="req-exp"
                className="block text-sm font-medium text-stone-700 mb-1"
              >
                Experience with pets
              </label>
              <select
                id="req-exp"
                value={experience}
                onChange={(e) => setExperience(e.target.value as PetExperience)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 bg-white"
              >
                <option value="first_time">First-time pet parent</option>
                <option value="some">Some experience</option>
                <option value="experienced">Experienced</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="req-message"
                className="block text-sm font-medium text-stone-700 mb-1"
              >
                Message to {pet.ownerFirstName} (20–500 characters)
              </label>
              <textarea
                id="req-message"
                rows={4}
                minLength={20}
                maxLength={500}
                placeholder="Tell the owner about your home, family, and why you'd like to meet this pet."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2"
                required
              />
            </div>

            {requestError && (
              <p role="alert" className="text-sm text-red-600 font-medium">
                {requestError}
              </p>
            )}

            <button
              type="submit"
              disabled={submittingRequest}
              className="w-full rounded-full bg-[#22C55E] hover:bg-green-600 disabled:opacity-60 py-3 text-white font-bold"
            >
              {submittingRequest ? 'Sending...' : 'Request a visit'}
            </button>
          </form>
        </div>
      )}

      {/* Report Modal */}
      {showReportModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-modal-title"
          className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <form
            onSubmit={handleSubmitReport}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2
                id="report-modal-title"
                className="font-display text-xl font-bold"
              >
                Report listing
              </h2>
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="text-sm text-stone-500 hover:text-stone-900"
              >
                Close
              </button>
            </div>

            <div className="space-y-2">
              {REPORT_REASONS.map((r) => (
                <label
                  key={r}
                  className="flex items-center gap-2.5 rounded-xl border border-stone-200 p-3 cursor-pointer hover:bg-stone-50"
                >
                  <input
                    type="radio"
                    name="report-reason"
                    checked={reportReason === r}
                    onChange={() => setReportReason(r)}
                  />
                  <span className="text-sm font-medium">
                    {REPORT_REASON_LABELS[r]}
                  </span>
                </label>
              ))}
            </div>

            <div>
              <label
                htmlFor="report-details"
                className="block text-sm font-medium text-stone-700 mb-1"
              >
                Details {reportReason === 'other' ? '(required)' : '(optional)'}
              </label>
              <textarea
                id="report-details"
                rows={3}
                maxLength={300}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                required={reportReason === 'other'}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                placeholder="Share what happened..."
              />
            </div>

            {reportError && (
              <p role="alert" className="text-sm text-red-600 font-medium">
                {reportError}
              </p>
            )}

            <button
              type="submit"
              disabled={submittingReport}
              className="w-full rounded-full bg-red-600 hover:bg-red-700 disabled:opacity-60 py-3 text-white font-bold"
            >
              {submittingReport ? 'Submitting...' : 'Submit Report'}
            </button>
          </form>
        </div>
      )}
    </main>
  );
}
