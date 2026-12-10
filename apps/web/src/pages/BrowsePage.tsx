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
import { MapPin, PawPrint, PlusCircle, RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PetCard } from '../components/PetCard';
import { api } from '../lib/api';
import { useDocumentTitle } from '../lib/useDocumentTitle';

const TYPE_PILLS: Array<{ value: '' | PetType; label: string }> = [
  { value: '', label: 'All Pets' },
  { value: 'dog', label: 'Dogs' },
  { value: 'cat', label: 'Cats' },
  { value: 'bird', label: 'Birds' },
  { value: 'other', label: 'Other' },
];

export function BrowsePage(): JSX.Element {
  const [city, setCity] = useState<SupportedCity>('Mangaluru');
  const [type, setType] = useState<'' | PetType>('');
  const [age, setAge] = useState<'' | AgeRange>('');
  const [page, setPage] = useState(1);

  useDocumentTitle(`Browse Pets in ${city} | PawsConnect`);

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

  const hasFilters = type !== '' || age !== '';

  return (
    <main className="max-w-6xl mx-auto px-4 py-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-stone-900">
            Browse Pets in {city}
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Always free. Pets are never sold here.
          </p>
        </div>

        <Link
          to="/list"
          className="inline-flex items-center gap-2 rounded-full bg-[#22C55E] hover:bg-green-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors"
        >
          <PlusCircle className="h-4 w-4" />
          List a Pet
        </Link>
      </div>

      {/* Filter Card */}
      <section className="rounded-2xl bg-white border border-stone-200 p-4 sm:p-5 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="filter-city"
              className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5"
            >
              City
            </label>
            <div className="relative flex items-center rounded-xl border border-stone-300 bg-stone-50 px-3 py-2.5 focus-within:border-[#2589FF] focus-within:bg-white">
              <MapPin className="h-4 w-4 text-[#F97316] shrink-0 mr-2" />
              <select
                id="filter-city"
                value={city}
                onChange={(e) => {
                  setCity(e.target.value as SupportedCity);
                  setPage(1);
                }}
                className="w-full bg-transparent text-sm font-semibold text-stone-900 outline-none cursor-pointer"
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
              className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5"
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
              className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm font-semibold text-stone-900 outline-none focus:border-[#2589FF] focus:bg-white cursor-pointer"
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

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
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
                  className={`rounded-full px-4 py-2 text-xs sm:text-sm font-bold border transition-colors ${
                    active
                      ? 'bg-[#FACC15] text-stone-900 border-stone-900 shadow-sm'
                      : 'bg-stone-100 text-stone-700 border-stone-300 hover:bg-stone-200'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setType('');
                setAge('');
                setPage(1);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-stone-900 underline"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset filters
            </button>
          )}
        </div>
      </section>

      {/* Results */}
      <div className="mt-7">
        {isLoading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-72 rounded-2xl bg-stone-200 animate-pulse"
              />
            ))}
          </div>
        )}

        {isError && (
          <div className="rounded-2xl bg-red-50 border border-red-200 p-6 text-center text-red-700">
            Could not load pets right now. Make sure the API server is running
            and try again.
          </div>
        )}

        {data && data.items.length === 0 && (
          <div className="rounded-3xl bg-white border border-stone-200 p-10 sm:p-14 text-center shadow-sm max-w-2xl mx-auto">
            <div className="mx-auto mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-[#F97316]">
              <PawPrint className="h-7 w-7" />
            </div>
            <h2 className="font-display text-2xl font-bold text-stone-900">
              No matching pets right now
            </h2>
            <p className="mt-2 text-sm text-stone-600 max-w-md mx-auto">
              {hasFilters
                ? 'No listings match the selected filters. Try viewing all pet types or posting a pet for rehoming.'
                : 'There are no active pet listings in Mangaluru yet. Be the first to post a pet looking for a caring home!'}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {hasFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setType('');
                    setAge('');
                    setPage(1);
                  }}
                  className="rounded-full border border-stone-300 bg-white hover:bg-stone-50 px-5 py-2.5 text-sm font-semibold text-stone-800"
                >
                  Show All Pets
                </button>
              )}
              <Link
                to="/list"
                className="rounded-full bg-[#22C55E] hover:bg-green-600 px-6 py-2.5 text-sm font-bold text-white"
              >
                List a Pet
              </Link>
            </div>
          </div>
        )}

        {data && data.items.length > 0 && (
          <>
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-4">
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
                  className="rounded-full border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-stone-800 disabled:opacity-40"
                >
                  Previous
                </button>
                <span className="text-sm font-medium text-stone-600">
                  Page {data.page} of {data.totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= data.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-full border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-stone-800 disabled:opacity-40"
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
