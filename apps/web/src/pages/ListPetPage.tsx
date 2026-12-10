import { useEffect, useState, type ChangeEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import {
  CreatePetSchema,
  NEUTERED_OPTIONS,
  PET_GENDERS,
  PET_TYPES,
  PRICE_BLOCK_MESSAGE,
  SUPPORTED_CITIES,
  TEMPERAMENT_LABELS,
  TEMPERAMENT_TAGS,
  VACCINATED_OPTIONS,
  containsPricePattern,
  formatPetAge,
  type NeuteredStatus,
  type PetGender,
  type PetType,
  type SupportedCity,
  type TemperamentTag,
  type VaccinatedStatus,
} from '@pawsconnect/shared';
import { ArrowLeft, ArrowRight, ImagePlus, Trash2 } from 'lucide-react';
import {
  api,
  ApiClientError,
  formatPetTypeLabel,
  resolvePhotoUrl,
  type PetPhoto,
} from '../lib/api';
import { useAuth } from '../lib/auth';
import { useDocumentTitle } from '../lib/useDocumentTitle';

interface LocalPreview {
  file: File;
  previewUrl: string;
}

export function ListPetPage(): JSX.Element {
  const { id } = useParams<{ id: string }>();
  const isEditMode = Boolean(id);
  useDocumentTitle(
    isEditMode ? 'Edit Listing | PawsConnect' : 'List a Pet | PawsConnect',
  );
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [type, setType] = useState<PetType>('dog');
  const [breed, setBreed] = useState('');
  const [ageYears, setAgeYears] = useState(0);
  const [ageMonthsPart, setAgeMonthsPart] = useState(3);
  const [gender, setGender] = useState<PetGender>('male');
  const [vaccinated, setVaccinated] = useState<VaccinatedStatus>('yes');
  const [neutered, setNeutered] = useState<NeuteredStatus>('no');
  const [temperament, setTemperament] = useState<TemperamentTag[]>([]);
  const [reason, setReason] = useState('');
  const [city, setCity] = useState<SupportedCity>(
    (user?.city as SupportedCity) ?? 'Mangaluru',
  );
  const [area, setArea] = useState('');

  const [localPhotos, setLocalPhotos] = useState<LocalPreview[]>([]);
  const [existingPhotos, setExistingPhotos] = useState<PetPhoto[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { data: existingPet } = useQuery({
    queryKey: ['pet', id],
    queryFn: () => api.getPet(id!),
    enabled: isEditMode,
  });

  useEffect(() => {
    if (!existingPet) return;
    setName(existingPet.name);
    setType(existingPet.type);
    setBreed(existingPet.breed ?? '');
    setAgeYears(Math.floor(existingPet.ageMonths / 12));
    setAgeMonthsPart(existingPet.ageMonths % 12);
    setGender(existingPet.gender);
    setVaccinated(existingPet.vaccinated);
    setNeutered(existingPet.neutered);
    setTemperament(existingPet.temperament as TemperamentTag[]);
    setReason(existingPet.reason);
    setCity(existingPet.city as SupportedCity);
    setArea(existingPet.area ?? '');
    setExistingPhotos(existingPet.photos);
  }, [existingPet]);

  const totalAgeMonths = ageYears * 12 + ageMonthsPart;
  const totalPhotosCount = existingPhotos.length + localPhotos.length;
  const hasPriceWarning = containsPricePattern(reason);

  function handleSelectFiles(e: ChangeEvent<HTMLInputElement>): void {
    setError(null);
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    if (totalPhotosCount + files.length > 6) {
      setError('You can upload at most 6 photos.');
      return;
    }

    for (const file of files) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        setError('Only JPG, PNG, and WebP photos are supported.');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setError('Each photo must be 5 MB or smaller.');
        return;
      }
    }

    const next = files.map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
    }));
    setLocalPhotos((prev) => [...prev, ...next]);
    e.target.value = '';
  }

  function removeLocalPhoto(index: number): void {
    setLocalPhotos((prev) => {
      const target = prev[index];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== index);
    });
  }

  function moveLocalPhoto(index: number, delta: -1 | 1): void {
    setLocalPhotos((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item!);
      return copy;
    });
  }

  async function removeExistingPhoto(photoId: string): Promise<void> {
    if (!id) return;
    setError(null);
    try {
      const res = await api.deletePetPhoto(id, photoId);
      setExistingPhotos(res.photos);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Could not remove photo.',
      );
    }
  }

  async function moveExistingPhoto(index: number, delta: -1 | 1): Promise<void> {
    if (!id) return;
    const target = index + delta;
    if (target < 0 || target >= existingPhotos.length) return;
    const copy = [...existingPhotos];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item!);
    setExistingPhotos(copy);
    try {
      const res = await api.reorderPetPhotos(
        id,
        copy.map((p) => p.id),
      );
      setExistingPhotos(res.photos);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Could not reorder photos.',
      );
    }
  }

  function toggleTemperament(tag: TemperamentTag): void {
    setTemperament((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  }

  function goToStep(nextStep: number): void {
    setError(null);
    if (step === 1 && nextStep > 1 && totalPhotosCount < 1) {
      setError('Please add at least 1 photo of your pet.');
      return;
    }
    if (step === 2 && nextStep > 2) {
      if (!name.trim()) {
        setError('Pet name is required.');
        return;
      }
      if (totalAgeMonths < 0 || totalAgeMonths > 300) {
        setError('Age must be between 0 and 300 months.');
        return;
      }
    }
    if (step === 3 && nextStep > 3) {
      if (hasPriceWarning) {
        setError(PRICE_BLOCK_MESSAGE);
        return;
      }
      if (reason.trim().length < 10) {
        setError('Please write at least 10 characters explaining why you are rehoming.');
        return;
      }
    }
    setStep(nextStep);
  }

  async function handlePublish(): Promise<void> {
    setError(null);
    const parsed = CreatePetSchema.safeParse({
      name,
      type,
      breed,
      ageMonths: totalAgeMonths,
      gender,
      vaccinated,
      neutered,
      temperament,
      reason,
      city,
      area,
    });
    if (!parsed.success) {
      setError(
        parsed.error.issues[0]?.message ?? 'Please review the form fields.',
      );
      return;
    }
    if (totalPhotosCount < 1) {
      setError('Please include at least 1 photo.');
      setStep(1);
      return;
    }

    setSubmitting(true);
    try {
      let petId = id;
      if (isEditMode && id) {
        await api.updatePet(id, parsed.data);
      } else {
        const created = await api.createPet(parsed.data);
        petId = created.id;
      }

      if (petId && localPhotos.length > 0) {
        await api.uploadPetPhotos(
          petId,
          localPhotos.map((p) => p.file),
        );
      }

      await queryClient.invalidateQueries({ queryKey: ['pets'] });
      await queryClient.invalidateQueries({ queryKey: ['my-pets'] });
      navigate(`/pets/${petId}`, { replace: true });
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Could not save listing. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="max-w-2xl mx-auto px-4 py-6 sm:py-8">
      <div className="rounded-3xl bg-white border border-stone-200 shadow-sm p-5 sm:p-8">
        <div className="flex items-center justify-between gap-2 mb-6">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">
              {isEditMode ? 'Edit listing' : 'List a pet for free'}
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 mt-0.5">
              Step {step} of 4 —{' '}
              {step === 1
                ? 'Photos'
                : step === 2
                  ? 'Pet details'
                  : step === 3
                    ? 'Reason for rehoming'
                    : 'Review & publish'}
            </p>
          </div>
          <div className="flex gap-1.5">
            {[1, 2, 3, 4].map((s) => (
              <span
                key={s}
                className={`h-2 w-6 rounded-full ${
                  s <= step ? 'bg-brand-orange' : 'bg-stone-200'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Step 1: Photos */}
        {step === 1 && (
          <div className="space-y-4">
            <p className="text-sm text-stone-700">
              Add <strong>1 to 6 photos</strong> (JPG, PNG, or WebP, max 5 MB
              each). Photos are public — avoid showing house numbers or
              children&apos;s faces.
            </p>

            <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-stone-300 bg-stone-50 hover:bg-stone-100 p-6 cursor-pointer text-center">
              <ImagePlus className="h-8 w-8 text-brand-orange mb-2" />
              <span className="text-sm font-semibold">Choose photos</span>
              <span className="text-xs text-stone-500 mt-0.5">
                {totalPhotosCount}/6 selected
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handleSelectFiles}
                className="sr-only"
              />
            </label>

            {(existingPhotos.length > 0 || localPhotos.length > 0) && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {existingPhotos.map((photo, idx) => (
                  <div
                    key={photo.id}
                    className="relative rounded-xl overflow-hidden border border-stone-200 bg-stone-100"
                  >
                    <img
                      src={resolvePhotoUrl(photo.url) ?? photo.url}
                      alt={`Uploaded pet ${idx + 1}`}
                      className="aspect-square w-full object-cover"
                    />
                    <div className="flex items-center justify-between p-1.5 bg-white text-xs">
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => moveExistingPhoto(idx, -1)}
                          disabled={idx === 0}
                          className="px-1.5 py-0.5 rounded border disabled:opacity-30"
                        >
                          &larr;
                        </button>
                        <button
                          type="button"
                          onClick={() => moveExistingPhoto(idx, 1)}
                          disabled={idx === existingPhotos.length - 1}
                          className="px-1.5 py-0.5 rounded border disabled:opacity-30"
                        >
                          &rarr;
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeExistingPhoto(photo.id)}
                        className="text-red-600 p-1"
                        aria-label="Remove photo"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}

                {localPhotos.map((photo, idx) => (
                  <div
                    key={photo.previewUrl}
                    className="relative rounded-xl overflow-hidden border border-stone-200 bg-stone-100"
                  >
                    <img
                      src={photo.previewUrl}
                      alt={`New pet preview ${idx + 1}`}
                      className="aspect-square w-full object-cover"
                    />
                    <div className="flex items-center justify-between p-1.5 bg-white text-xs">
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => moveLocalPhoto(idx, -1)}
                          disabled={idx === 0}
                          className="px-1.5 py-0.5 rounded border disabled:opacity-30"
                        >
                          &larr;
                        </button>
                        <button
                          type="button"
                          onClick={() => moveLocalPhoto(idx, 1)}
                          disabled={idx === localPhotos.length - 1}
                          className="px-1.5 py-0.5 rounded border disabled:opacity-30"
                        >
                          &rarr;
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeLocalPhoto(idx)}
                        className="text-red-600 p-1"
                        aria-label="Remove photo"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Step 2: Details */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="pet-name"
                  className="block text-sm font-medium mb-1"
                >
                  Pet Name *
                </label>
                <input
                  id="pet-name"
                  type="text"
                  maxLength={40}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Poppy"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2"
                />
              </div>

              <div>
                <label
                  htmlFor="pet-type"
                  className="block text-sm font-medium mb-1"
                >
                  Type *
                </label>
                <select
                  id="pet-type"
                  value={type}
                  onChange={(e) => setType(e.target.value as PetType)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 bg-white capitalize"
                >
                  {PET_TYPES.map((t) => (
                    <option key={t} value={t} className="capitalize">
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="pet-breed"
                  className="block text-sm font-medium mb-1"
                >
                  Breed (optional)
                </label>
                <input
                  id="pet-breed"
                  type="text"
                  maxLength={40}
                  value={breed}
                  onChange={(e) => setBreed(e.target.value)}
                  placeholder="Indie / mixed"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2"
                />
              </div>

              <div>
                <label
                  htmlFor="pet-gender"
                  className="block text-sm font-medium mb-1"
                >
                  Gender *
                </label>
                <select
                  id="pet-gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value as PetGender)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 bg-white capitalize"
                >
                  {PET_GENDERS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="age-years"
                  className="block text-sm font-medium mb-1"
                >
                  Age (Years)
                </label>
                <input
                  id="age-years"
                  type="number"
                  min={0}
                  max={25}
                  value={ageYears}
                  onChange={(e) => setAgeYears(Math.max(0, Number(e.target.value)))}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2"
                />
              </div>
              <div>
                <label
                  htmlFor="age-months"
                  className="block text-sm font-medium mb-1"
                >
                  Age (Months)
                </label>
                <input
                  id="age-months"
                  type="number"
                  min={0}
                  max={11}
                  value={ageMonthsPart}
                  onChange={(e) =>
                    setAgeMonthsPart(
                      Math.min(11, Math.max(0, Number(e.target.value))),
                    )
                  }
                  className="w-full rounded-xl border border-stone-300 px-3 py-2"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="pet-vaccinated"
                  className="block text-sm font-medium mb-1"
                >
                  Vaccinated *
                </label>
                <select
                  id="pet-vaccinated"
                  value={vaccinated}
                  onChange={(e) =>
                    setVaccinated(e.target.value as VaccinatedStatus)
                  }
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 bg-white capitalize"
                >
                  {VACCINATED_OPTIONS.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="pet-neutered"
                  className="block text-sm font-medium mb-1"
                >
                  Neutered / Spayed *
                </label>
                <select
                  id="pet-neutered"
                  value={neutered}
                  onChange={(e) =>
                    setNeutered(e.target.value as NeuteredStatus)
                  }
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 bg-white capitalize"
                >
                  {NEUTERED_OPTIONS.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <span className="block text-sm font-medium mb-1.5">
                Temperament (optional)
              </span>
              <div className="flex flex-wrap gap-2">
                {TEMPERAMENT_TAGS.map((tag) => {
                  const active = temperament.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTemperament(tag)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-medium border ${
                        active
                          ? 'bg-brand-ink text-white border-brand-ink'
                          : 'bg-stone-50 text-stone-700 border-stone-300'
                      }`}
                    >
                      {TEMPERAMENT_LABELS[tag]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="pet-city"
                  className="block text-sm font-medium mb-1"
                >
                  City *
                </label>
                <select
                  id="pet-city"
                  value={city}
                  onChange={(e) => setCity(e.target.value as SupportedCity)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 bg-white"
                >
                  {SUPPORTED_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="pet-area"
                  className="block text-sm font-medium mb-1"
                >
                  Area / Locality (never full address)
                </label>
                <input
                  id="pet-area"
                  type="text"
                  maxLength={60}
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="e.g. Kadri"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2"
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Reason */}
        {step === 3 && (
          <div className="space-y-4">
            <div>
              <label
                htmlFor="pet-reason"
                className="block text-sm font-medium mb-1.5"
              >
                Why are you rehoming {name || 'this pet'}? (10–500 characters) *
              </label>
              <textarea
                id="pet-reason"
                rows={5}
                maxLength={500}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Share their story, diet, habits, and the kind of home that suits them best."
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5"
              />
              <p className="mt-1 text-xs text-stone-500">
                {reason.trim().length}/500 characters · No prices or fees
                allowed.
              </p>
            </div>

            {hasPriceWarning && (
              <p role="alert" className="text-sm font-semibold text-red-600">
                {PRICE_BLOCK_MESSAGE}
              </p>
            )}
          </div>
        )}

        {/* Step 4: Review */}
        {step === 4 && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-stone-50 border border-stone-200 p-4 space-y-2 text-sm">
              <p className="font-display text-xl font-bold">{name}</p>
              <p>
                {formatPetTypeLabel(type)}
                {breed ? ` (${breed})` : ''} · {formatPetAge(totalAgeMonths)} ·{' '}
                <span className="capitalize">{gender}</span>
              </p>
              <p>
                Vaccinated: <strong className="capitalize">{vaccinated}</strong>{' '}
                · Neutered: <strong className="capitalize">{neutered}</strong>
              </p>
              <p>
                Location: <strong>{area ? `${area}, ${city}` : city}</strong>
              </p>
              <p>
                Photos attached: <strong>{totalPhotosCount}</strong>
              </p>
              <p className="text-stone-700 pt-1">{reason}</p>
            </div>
            <p className="text-xs text-stone-500">
              Your phone number stays hidden until you approve a visit request.
            </p>
          </div>
        )}

        {error && (
          <p role="alert" className="mt-4 text-sm font-semibold text-red-600">
            {error}
          </p>
        )}

        <div className="mt-6 flex items-center justify-between gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => goToStep(step - 1)}
              className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 px-5 py-2.5 text-sm font-semibold"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
          ) : (
            <span />
          )}

          {step < 4 ? (
            <button
              type="button"
              onClick={() => goToStep(step + 1)}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-ink hover:bg-stone-800 px-6 py-2.5 text-sm font-semibold text-white"
            >
              Next
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handlePublish}
              className="rounded-full bg-brand-green hover:bg-green-600 disabled:opacity-60 px-7 py-2.5 text-sm font-bold text-white"
            >
              {submitting
                ? 'Publishing...'
                : isEditMode
                  ? 'Save Changes'
                  : 'Publish Listing'}
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
