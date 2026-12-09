import { useQuery } from '@tanstack/react-query';
import { ArrowDown, HeartHandshake, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PetCard } from '../components/PetCard';
import { api } from '../lib/api';

export function HomePage(): JSX.Element {
  const { data } = useQuery({
    queryKey: ['pets', 'featured'],
    queryFn: () => api.browsePets({ page: 1 }),
  });

  const featuredPets = data?.items.slice(0, 6) ?? [];

  return (
    <div>
      {/* Hero section inspired by PawsConnect Figma home.png */}
      <section className="relative bg-brand-ink text-white overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,rgba(37,137,255,0.22),transparent_50%),radial-gradient(circle_at_75%_65%,rgba(249,115,22,0.22),transparent_50%)]"
        />
        <div className="relative max-w-5xl mx-auto px-4 py-16 sm:py-24 flex flex-col items-center text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1 text-xs font-medium text-brand-gold border border-white/15">
            Mangaluru · 100% Free Adoption &amp; Rehoming
          </span>

          <h1 className="mt-6 font-display text-5xl sm:text-7xl font-bold tracking-tight leading-none">
            <span className="text-brand-blue block sm:inline">Adopt. </span>
            <span className="text-brand-orange block sm:inline">
              Don&apos;t Buy.
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-base sm:text-lg text-stone-300">
            Rehome a pet safely to a caring home in Mangaluru, or meet your next
            companion. Zero fees, verified phone accounts, and contact shared
            only after you approve.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3 w-full sm:w-auto">
            <Link
              to="/browse"
              className="w-full sm:w-auto rounded-full bg-brand-gold hover:bg-yellow-300 px-7 py-3.5 text-base font-bold text-brand-ink transition-colors"
            >
              Browse Pets
            </Link>
            <Link
              to="/list"
              className="w-full sm:w-auto rounded-full bg-brand-green hover:bg-green-400 px-7 py-3.5 text-base font-bold text-white transition-colors"
            >
              List a Pet
            </Link>
          </div>

          <a
            href="#how-it-works"
            aria-label="Scroll to How it works"
            className="mt-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/30 text-white/80 hover:text-white hover:border-white"
          >
            <ArrowDown className="h-4 w-4" />
          </a>
        </div>
      </section>

      {/* How it works section inspired by working.png */}
      <section id="how-it-works" className="bg-brand-taupe text-white">
        <div className="max-w-5xl mx-auto px-4 py-14 sm:py-16 grid md:grid-cols-2 gap-10 items-center">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-brand-ink">
              How it works
            </h2>
            <ol className="mt-8 relative border-l-2 border-brand-ink/80 ml-3 space-y-8 pl-7">
              <li className="relative">
                <span className="absolute -left-[37px] top-0.5 h-5 w-5 rounded-full bg-brand-ink" />
                <h3 className="font-display text-xl font-bold text-brand-ink">
                  Find Your Pet
                </h3>
                <p className="mt-1 text-stone-100 text-sm sm:text-base">
                  Browse dogs, cats, birds, and more in Mangaluru by age and
                  locality.
                </p>
              </li>
              <li className="relative">
                <span className="absolute -left-[37px] top-0.5 h-5 w-5 rounded-full bg-brand-ink" />
                <h3 className="font-display text-xl font-bold text-brand-ink">
                  Know Your Pet
                </h3>
                <p className="mt-1 text-stone-100 text-sm sm:text-base">
                  Send a short visit request. Phone &amp; WhatsApp unlock only
                  when the owner approves.
                </p>
              </li>
              <li className="relative">
                <span className="absolute -left-[37px] top-0.5 h-5 w-5 rounded-full bg-brand-ink" />
                <h3 className="font-display text-xl font-bold text-brand-ink">
                  Take Your Pet Home
                </h3>
                <p className="mt-1 text-stone-100 text-sm sm:text-base">
                  Meet in person, verify vaccination records, and adopt for
                  free.
                </p>
              </li>
            </ol>
          </div>

          <div className="rounded-3xl bg-brand-taupe-dark/70 border border-white/15 p-6 sm:p-8 space-y-4">
            <div className="inline-flex items-center gap-2 text-brand-gold font-semibold text-sm">
              <ShieldCheck className="h-5 w-5" />
              Safety &amp; Privacy First
            </div>
            <h3 className="font-display text-2xl font-bold">
              Our Story &amp; Promise
            </h3>
            <p className="text-stone-100 text-sm sm:text-base leading-relaxed">
              PawsConnect was built so people who move cities or rescue stray
              pets never have to rely on scattered social media posts. Pets are
              never sold here — any price or fee is blocked automatically.
            </p>
            <Link
              to="/safety"
              className="inline-flex items-center gap-2 rounded-full bg-white text-brand-ink px-5 py-2.5 text-sm font-semibold hover:bg-stone-100"
            >
              <HeartHandshake className="h-4 w-4 text-brand-orange" />
              Read the Safety Guide
            </Link>
          </div>
        </div>
      </section>

      {/* Featured / recent pets */}
      <section className="max-w-5xl mx-auto px-4 py-12 sm:py-16">
        <div className="flex items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-brand-ink">
              Pets waiting for a home
            </h2>
            <p className="text-sm text-stone-600 mt-1">
              Recently listed in Mangaluru
            </p>
          </div>
          <Link
            to="/browse"
            className="text-sm font-semibold text-brand-blue hover:underline shrink-0"
          >
            View all &rarr;
          </Link>
        </div>

        {featuredPets.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {featuredPets.map((pet) => (
              <PetCard key={pet.id} pet={pet} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl bg-white border border-stone-200 p-8 text-center">
            <p className="text-stone-600">
              No active listings yet in Mangaluru. Have a pet to rehome?
            </p>
            <Link
              to="/list"
              className="mt-4 inline-flex rounded-full bg-brand-green px-6 py-2.5 text-sm font-semibold text-white"
            >
              Post the first listing
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
