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
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Flag,
  MapPin,
  PawPrint,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import { api, ApiClientError } from '../lib/api';
import { useAuth } from '../lib/auth';

export function PetDetailPage(): JSX.Element {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const [photoIndex, setPhotoIndex] = useState(0);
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

  if (isLoading) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-8">
        <div className="h-80 rounded-3xl bg-stone-200 animate-pulse" />
      </main>
    );
  }

  if (isError || !pet) {
    return (
      <main className="max-w-xl mx-auto px-4 py-12 text-center">
        <h1 className="font-serif text-2xl font-bold">Pet not found</h1>
        <p className="mt-2 text-stone-600">
          This listing may have been adopted or removed.
        </p>
        <Link
          to="/browse"
          className="mt-5 inline-flex rounded-full bg-brand-ink px-5 py-2.5 text-sm font-semibold text-white"
        >
          Back to Browse
        </Link>
      </main>
    );
  }

  const photos = pet.photos;
  const activePhoto = photos[photoIndex] ?? photos[0];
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
          title: `Adopt ${pet.name} on PawsConnect`,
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
    <div>
      {/* Atmospheric Hero Banner matching Figma Pet Selection Dog/Cat.png */}
      <section className="relative bg-stone-900 text-white overflow-hidden">
        <div className="relative min-h-[420px] sm:min-h-[480px] flex flex-col justify-between">
          {activePhoto ? (
            <img
              src={activePhoto.url}
              alt={`${pet.name} — ${pet.type}`}
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-stone-800 text-stone-600">
              <PawPrint className="h-20 w-20" />
            </div>
          )}

          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/45 to-black/75"
          />

          {/* Top Bar */}
          <div className="relative max-w-4xl w-full mx-auto px-4 pt-4 flex items-center justify-between gap-3">
            <Link
              to="/browse"
              className="inline-flex items-center gap-1 rounded-full bg-black/45 backdrop-blur-sm px-3.5 py-1.5 text-xs sm:text-sm tracking-[0.15em] text-stone-100 hover:bg-black/65"
            >
              &lsaquo; Back
            </Link>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-1.5 rounded-full bg-black/45 backdrop-blur-sm px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-black/65"
              >
                <Share2 className="h-3.5 w-3.5" />
                {shareFeedback ?? 'Share'}
              </button>
              <button
                type="button"
                onClick={openReport}
                className="inline-flex items-center gap-1.5 rounded-full bg-black/45 backdrop-blur-sm px-3.5 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-950/80"
              >
                <Flag className="h-3.5 w-3.5" />
                Report
              </button>
            </div>
          </div>

          {/* Gallery Arrows */}
          {photos.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous photo"
                onClick={() =>
                  setPhotoIndex((i) => (i - 1 + photos.length) % photos.length)
                }
                className="absolute left-3 top-1/2 -translate-y-1/2 z-10 h-10 w-10 rounded-full bg-black/55 text-white flex items-center justify-center hover:bg-black/75"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="Next photo"
                onClick={() => setPhotoIndex((i) => (i + 1) % photos.length)}
                className="absolute right-3 top-1/2 -translate-y-1/2 z-10 h-10 w-10 rounded-full bg-black/55 text-white flex items-center justify-center hover:bg-black/75"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}

          {/* Centered Overlay matching John / Age / Location / Schedule a Visit! */}
          <div className="relative max-w-xl mx-auto px-4 py-10 text-center flex flex-col items-center">
            <span
              className={`mb-2 rounded-full px-3 py-0.5 text-xs font-bold uppercase tracking-wider ${
                pet.status === 'available'
                  ? 'bg-brand-green text-white'
                  : 'bg-brand-gold text-brand-ink'
              }`}
            >
              {pet.status}
            </span>

            <h1 className="font-serif text-4xl sm:text-6xl font-bold tracking-wider drop-shadow-lg">
              {pet.name}
            </h1>
            <p className="mt-1 text-lg sm:text-xl font-bold tracking-wide drop-shadow">
              {formatPetAge(pet.ageMonths)}
            </p>
            <p className="mt-1 inline-flex items-center gap-1.5 text-base sm:text-lg font-semibold text-stone-100 drop-shadow">
              <MapPin className="h-4 w-4 text-white" />
              <span>{pet.area ? `${pet.area}, ${pet.city}` : pet.city}</span>
            </p>

            {!pet.isOwner && (
              <div className="mt-6 w-full max-w-xs">
                {pet.hasPendingRequest ? (
                  <Link
                    to="/my-requests"
                    className="block w-full rounded-xl bg-white/90 text-brand-ink py-3 px-6 font-bold text-sm shadow-lg"
                  >
                    Visit Request Pending &rarr;
                  </Link>
                ) : pet.status === 'available' ? (
                  <button
                    type="button"
                    onClick={openVisitRequest}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-brand-green hover:bg-green-500 text-white py-3 px-6 text-base sm:text-lg font-bold tracking-wider shadow-[0_0_24px_rgba(34,197,94,0.45)] transition-all"
                  >
                    <CalendarCheck className="h-5 w-5" />
                    Schedule a Visit!
                  </button>
                ) : (
                  <div className="rounded-xl bg-brand-gold text-brand-ink py-2.5 px-5 text-sm font-bold">
                    Currently {pet.status}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Thumbnails */}
        {photos.length > 1 && (
          <div className="bg-black/80 px-4 py-3 flex justify-center gap-2 overflow-x-auto">
            {photos.map((photo, idx) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => setPhotoIndex(idx)}
                className={`h-14 w-16 shrink-0 rounded-xl overflow-hidden border-2 ${
                  idx === photoIndex
                    ? 'border-brand-gold'
                    : 'border-transparent opacity-65'
                }`}
              >
                <img
                  src={photo.url}
                  alt={`${pet.name} thumbnail ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </section>

      {/* PRD Details Card below hero */}
      <main className="max-w-3xl mx-auto px-4 py-6 sm:py-8 space-y-5">
        {reportMessage && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900">
            {reportMessage}
          </div>
        )}

        {requestSuccess && (
          <div className="rounded-2xl bg-green-50 border border-green-200 p-4 text-sm text-green-900 flex flex-wrap items-center justify-between gap-2">
            <span>
              Visit request sent! You&apos;ll see {pet.ownerFirstName}&apos;s
              phone &amp; WhatsApp once approved.
            </span>
            <Link to="/my-requests" className="font-semibold underline">
              View My Requests
            </Link>
          </div>
        )}

        <div className="rounded-3xl bg-white border border-stone-200 p-5 sm:p-7 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                {pet.type}
                {pet.breed ? ` · ${pet.breed}` : ''} · {listedLabel}
              </p>
              <p className="text-sm text-stone-700 mt-1">
                Listed by <strong>{pet.ownerFirstName}</strong>
              </p>
            </div>

            {pet.isOwner && (
              <div className="flex gap-2">
                <Link
                  to={`/pets/${pet.id}/edit`}
                  className="rounded-full border border-stone-300 px-4 py-2 text-xs font-semibold hover:bg-stone-50"
                >
                  Edit Listing
                </Link>
                <Link
                  to="/my-listings"
                  className="rounded-full bg-brand-ink text-white px-4 py-2 text-xs font-semibold"
                >
                  Manage Requests
                </Link>
              </div>
            )}
          </div>

          <dl className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl bg-stone-50 border border-stone-200 p-3">
              <dt className="text-xs text-stone-500">Gender</dt>
              <dd className="mt-0.5 font-semibold capitalize">{pet.gender}</dd>
            </div>
            <div className="rounded-2xl bg-stone-50 border border-stone-200 p-3">
              <dt className="text-xs text-stone-500">Vaccinated</dt>
              <dd className="mt-0.5 font-semibold capitalize">
                {pet.vaccinated}
              </dd>
            </div>
            <div className="rounded-2xl bg-stone-50 border border-stone-200 p-3">
              <dt className="text-xs text-stone-500">Neutered</dt>
              <dd className="mt-0.5 font-semibold capitalize">
                {pet.neutered}
              </dd>
            </div>
          </dl>

          {pet.temperament.length > 0 && (
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wide text-stone-500 mb-2">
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
            <h2 className="text-xs font-semibold uppercase tracking-wide text-stone-500 mb-1.5">
              Reason for rehoming
            </h2>
            <p className="text-stone-800 leading-relaxed whitespace-pre-line">
              {pet.reason}
            </p>
          </div>

          <div className="rounded-2xl bg-stone-50 border border-stone-200 p-4 flex items-center justify-between gap-3 text-xs sm:text-sm">
            <div className="flex items-center gap-2 text-stone-700">
              <ShieldCheck className="h-5 w-5 text-brand-green shrink-0" />
              <span>
                Adoption is always free. Phone &amp; WhatsApp unlock only after
                the owner approves your visit.
              </span>
            </div>
            <Link
              to="/safety"
              className="font-semibold text-brand-blue hover:underline shrink-0"
            >
              Safety guide
            </Link>
          </div>
        </div>
      </main>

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
                className="font-serif text-xl font-bold"
              >
                Request a visit with {pet.name}
              </h2>
              <button
                type="button"
                onClick={() => setShowRequestModal(false)}
                className="text-sm text-stone-500 hover:text-brand-ink"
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
                  className={`flex-1 rounded-xl border py-2 text-sm font-medium ${
                    !hasOtherPets
                      ? 'border-brand-ink bg-brand-ink text-white'
                      : 'border-stone-300'
                  }`}
                >
                  No
                </button>
                <button
                  type="button"
                  onClick={() => setHasOtherPets(true)}
                  className={`flex-1 rounded-xl border py-2 text-sm font-medium ${
                    hasOtherPets
                      ? 'border-brand-ink bg-brand-ink text-white'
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
              className="w-full rounded-full bg-brand-green hover:bg-green-600 disabled:opacity-60 py-3 text-white font-semibold"
            >
              {submittingRequest ? 'Sending...' : 'Send Visit Request'}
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
                className="font-serif text-xl font-bold"
              >
                Report listing
              </h2>
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="text-sm text-stone-500 hover:text-brand-ink"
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
              className="w-full rounded-full bg-red-600 hover:bg-red-700 disabled:opacity-60 py-3 text-white font-semibold"
            >
              {submittingReport ? 'Submitting...' : 'Submit Report'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
