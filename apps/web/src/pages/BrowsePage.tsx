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
import { MapPin, PlusCircle, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PetCard } from '../components/PetCard';
import { api } from '../lib/api';

const TYPE_PILLS: Array<{
  value: '' | PetType;
  label: string;
  art?: string;
}> = [
  { value: '', label: 'ALL' },
  { value: 'cat', label: 'CATS', art: '/assets/cat-pill.png' },
  { value: 'dog', label: 'DOGS', art: '/assets/dog-pill.png' },
  { value: 'bird', label: 'BIRDS', art: '/assets/bird-pill.png' },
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
    <main className="relative min-h-[calc(100vh-4rem)] bg-[#3D3533] text-white overflow-hidden">
      <img
        src="/assets/hero-dog.webp"
        alt=""
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 h-full w-full object-cover opacity-20 blur-sm"
      />

      <div className="relative max-w-5xl mx-auto px-4 py-6 sm:py-8">
        {/* Top Location + Age + List CTA bar matching Figma Services.png */}
        <div className="flex flex-col items-center gap-4">
          <div className="w-full flex flex-wrap items-center justify-between gap-3">
            <Link
              to="/"
              className="text-xs sm:text-sm tracking-[0.2em] text-stone-200 hover:text-white"
            >
              &lsaquo; Home
            </Link>

            <Link
              to="/list"
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-green hover:bg-green-500 px-4 py-2 text-xs sm:text-sm font-bold text-white shadow"
            >
              <PlusCircle className="h-4 w-4" />
              List a Pet
            </Link>
          </div>

          <div className="w-full max-w-xl grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="relative flex items-center rounded-full bg-white/75 backdrop-blur-md text-brand-ink px-4 py-2.5 shadow-md">
              <MapPin className="h-4 w-4 text-stone-700 shrink-0 mr-2" />
              <label htmlFor="filter-city" className="sr-only">
                Location
              </label>
              <select
                id="filter-city"
                value={city}
                onChange={(e) => {
                  setCity(e.target.value as SupportedCity);
                  setPage(1);
                }}
                className="w-full bg-transparent font-serif text-base font-semibold outline-none appearance-none cursor-pointer"
              >
                {SUPPORTED_CITIES.map((c) => (
                  <option key={c} value={c} className="text-brand-ink">
                    {c}
                  </option>
                ))}
              </select>
              <Search className="h-4 w-4 text-stone-700 shrink-0 ml-2 pointer-events-none" />
            </div>

            <div className="relative flex items-center rounded-full bg-white/75 backdrop-blur-md text-brand-ink px-4 py-2.5 shadow-md">
              <label htmlFor="filter-age" className="sr-only">
                Age Range
              </label>
              <select
                id="filter-age"
                value={age}
                onChange={(e) => {
                  setAge(e.target.value as '' | AgeRange);
                  setPage(1);
                }}
                className="w-full bg-transparent font-serif text-sm sm:text-base font-semibold outline-none cursor-pointer"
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

          {/* Figma Category Pills: CATS / DOGS / BIRDS */}
          <div
            role="group"
            aria-label="Filter by pet type"
            className="flex flex-wrap justify-center gap-2.5 pt-1"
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
                  className={`relative overflow-hidden min-w-[96px] sm:min-w-[118px] rounded-2xl px-5 py-2.5 text-xs font-bold tracking-[0.22em] border-2 transition-all ${
                    active
                      ? 'bg-brand-gold text-brand-ink border-brand-ink shadow-md scale-[1.03]'
                      : 'bg-brand-pill text-stone-800 border-stone-800/70 hover:bg-white'
                  }`}
                >
                  {active && pill.art && (
                    <img
                      src={pill.art}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 h-full w-full object-contain opacity-25"
                    />
                  )}
                  <span className="relative z-10">{pill.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Results */}
        <div className="mt-8">
          {isLoading && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="aspect-[4/3] rounded-[26px] bg-white/10 animate-pulse"
                />
              ))}
            </div>
          )}

          {isError && (
            <div className="rounded-2xl bg-red-950/80 border border-red-400/40 p-6 text-center text-red-100">
              Could not load pets right now. Please try again.
            </div>
          )}

          {data && data.items.length === 0 && (
            <div className="rounded-3xl bg-black/35 backdrop-blur-md border border-white/15 p-10 text-center flex flex-col items-center">
              <img
                src="/assets/bird-pill.png"
                alt=""
                aria-hidden="true"
                className="h-24 w-24 object-contain invert opacity-80 mb-3"
              />
              <p className="font-serif text-2xl font-bold text-white tracking-wide">
                Yet To Be Added
              </p>
              <p className="mt-1 text-sm text-stone-300">
                No matching pets right now. Try clearing a filter or post a
                listing.
              </p>
            </div>
          )}

          {data && data.items.length > 0 && (
            <>
              <p className="text-xs text-stone-300 mb-3 text-center sm:text-left">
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
                    className="rounded-full border border-white/30 bg-black/40 px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span className="text-sm text-stone-200">
                    Page {data.page} of {data.totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= data.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="rounded-full border border-white/30 bg-black/40 px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </main>
  );
}
