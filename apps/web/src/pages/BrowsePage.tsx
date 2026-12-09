import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AGE_RANGES,
  AGE_RANGE_LABELS,
  PET_TYPES,
  SUPPORTED_CITIES,
  type AgeRange,
  type PetType,
  type SupportedCity,
} from '@pawsconnect/shared';
import { MapPin, PlusCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PetCard } from '../components/PetCard';
import { api } from '../lib/api';

const TYPE_PILLS: Array<{ value: '' | PetType; label: string }> = [
  { value: '', label: 'ALL' },
  { value: 'cat', label: 'CATS' },
  { value: 'dog', label: 'DOGS' },
  { value: 'bird', label: 'BIRDS' },
  { value: 'other', label: 'OTHER' },
];

export function BrowsePage(): JSX.Element {
  const [city, setCity] = useState<SupportedCity>('Mangaluru');
  const [type, setType] = useState<'' | PetType>('');
  const [age, setAge] = useState<'' | AgeRange>('');
  const [page, setPage] = useState(1);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['pets', 'browse', city, type, age, page],
    queryFn: () =>
      api.browsePets({
        city,
        ...(type ? { type } : {}),
        ...(age ? { age } : {}),
        page,
      }),
  });

  return (
    <main className="max-w-5xl mx-auto px-4 py-6 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">
            Find a companion
          </h1>
          <p className="text-sm text-stone-600">
            Free adoption &amp; rehoming in Mangaluru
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

      {/* Filters styled after Services Dogs/Cats/Birds.png */}
      <div className="mt-5 space-y-4 rounded-2xl bg-white border border-stone-200 p-4 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="filter-city"
              className="block text-xs font-semibold uppercase tracking-wide text-stone-500 mb-1"
            >
              Location
            </label>
            <div className="relative">
              <MapPin className="h-4 w-4 text-brand-orange absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="filter-city"
                value={city}
                onChange={(e) => {
                  setCity(e.target.value as SupportedCity);
                  setPage(1);
                }}
                className="w-full rounded-full border border-stone-300 bg-stone-50 pl-9 pr-4 py-2 text-sm font-medium outline-none focus:border-brand-blue"
              >
                {SUPPORTED_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="filter-age"
              className="block text-xs font-semibold uppercase tracking-wide text-stone-500 mb-1"
            >
              Age Range
            </label>
            <select
              id="filter-age"
              value={age}
              onChange={(e) => {
                setAge(e.target.value as '' | AgeRange);
                setPage(1);
              }}
              className="w-full rounded-full border border-stone-300 bg-stone-50 px-4 py-2 text-sm font-medium outline-none focus:border-brand-blue"
            >
              <option value="">All ages</option>
              {AGE_RANGES.map((r) => (
                <option key={r} value={r}>
                  {AGE_RANGE_LABELS[r]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div
          role="group"
          aria-label="Filter by pet type"
          className="flex flex-wrap gap-2"
        >
          {TYPE_PILLS.map((pill) => {
            const active = type === pill.value;
            return (
              <button
                key={pill.label}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setType(pill.value as '' | (typeof PET_TYPES)[number]);
                  setPage(1);
                }}
                className={`rounded-full px-5 py-1.5 text-xs font-bold tracking-wider border transition-colors ${
                  active
                    ? 'bg-brand-gold text-brand-ink border-amber-400 shadow-sm'
                    : 'bg-stone-100 text-stone-700 border-stone-200 hover:bg-stone-200'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results */}
      <div className="mt-6">
        {isLoading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-64 rounded-2xl bg-stone-200 animate-pulse"
              />
            ))}
          </div>
        )}

        {isError && (
          <div className="rounded-2xl bg-red-50 border border-red-200 p-6 text-center text-red-700">
            Could not load pets right now. Please try again.
          </div>
        )}

        {data && data.items.length === 0 && (
          <div className="rounded-2xl bg-white border border-stone-200 p-10 text-center">
            <p className="font-display text-xl font-bold text-brand-ink">
              No matching pets right now
            </p>
            <p className="mt-1 text-sm text-stone-600">
              Try clearing one of your filters or check back soon.
            </p>
          </div>
        )}

        {data && data.items.length > 0 && (
          <>
            <p className="text-xs text-stone-500 mb-3">
              Showing {data.items.length} of {data.total} pet
              {data.total === 1 ? '' : 's'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {data.items.map((pet) => (
                <PetCard key={pet.id} pet={pet} />
              ))}
            </div>

            {data.totalPages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-full border border-stone-300 bg-white px-4 py-2 text-sm font-medium disabled:opacity-40"
                >
                  Previous
                </button>
                <span className="text-sm text-stone-600">
                  Page {data.page} of {data.totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= data.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-full border border-stone-300 bg-white px-4 py-2 text-sm font-medium disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
