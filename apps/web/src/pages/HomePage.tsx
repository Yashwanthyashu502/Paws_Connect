import { useQuery } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, HeartHandshake, ShieldCheck } from 'lucide-react';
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
      {/* Hero section matching Figma home.png */}
      <section
        id="top"
        className="relative min-h-[78vh] sm:min-h-[85vh] flex items-center justify-center text-white overflow-hidden bg-brand-ink"
      >
        <img
          src="/assets/hero-dog.webp"
          alt="Gentle hand petting a friendly Indie dog"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-black/65 via-black/45 to-black/75"
        />

        <div className="relative max-w-4xl mx-auto px-4 py-16 flex flex-col items-center text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-black/45 backdrop-blur-sm px-4 py-1 text-xs font-semibold tracking-wider uppercase text-brand-gold border border-white/20">
            Mangaluru · 100% Free Adoption &amp; Rehoming
          </span>

          <h1
            className="mt-6 font-brush text-6xl sm:text-8xl leading-[0.95] tracking-wide select-none"
            style={{
              textShadow: '0 4px 18px rgba(0,0,0,0.75)',
            }}
          >
            <span className="text-brand-blue block drop-shadow-[0_2px_0_rgba(255,255,255,0.85)]">
              Adopt.
            </span>
            <span className="text-brand-orange block mt-1 drop-shadow-[0_2px_0_rgba(255,255,255,0.85)]">
              Don&apos;t Buy.
            </span>
          </h1>

          <p className="mt-6 max-w-lg text-sm sm:text-base text-stone-200 font-medium drop-shadow">
            Rehome a pet safely to a loving family in Mangaluru. Verified phone
            accounts, zero fees, and contact shared only after approval.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3 w-full sm:w-auto">
            <Link
              to="/browse"
              className="w-full sm:w-auto rounded-full bg-brand-gold hover:bg-yellow-300 px-8 py-3.5 text-sm sm:text-base font-bold tracking-wide text-brand-ink shadow-lg transition-colors"
            >
              Browse Pets
            </Link>
            <Link
              to="/list"
              className="w-full sm:w-auto rounded-full bg-brand-green hover:bg-green-400 px-8 py-3.5 text-sm sm:text-base font-bold tracking-wide text-white shadow-lg transition-colors"
            >
              List a Pet
            </Link>
          </div>

          <a
            href="#how-it-works"
            aria-label="Scroll to How it works"
            className="mt-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/60 text-white/90 hover:bg-white/15 transition-colors"
          >
            <ArrowDown className="h-4 w-4" />
          </a>
        </div>
      </section>

      {/* How it works section matching Figma working.png */}
      <section id="how-it-works" className="bg-brand-taupe">
        <div className="max-w-6xl mx-auto grid md:grid-cols-12 items-stretch">
          <div className="md:col-span-7 px-6 sm:px-12 py-12 sm:py-16 relative">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-brush text-4xl sm:text-5xl text-brand-ink">
                How it works
              </h2>
              <a
                href="#top"
                aria-label="Back to top"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/60 text-white hover:bg-white/15"
              >
                <ArrowUp className="h-4 w-4" />
              </a>
            </div>

            <ol className="mt-10 relative border-l-[3px] border-brand-ink ml-3 space-y-9 pl-8">
              <li className="relative">
                <span className="absolute -left-[43px] top-1 h-5 w-5 rounded-full bg-brand-ink" />
                <h3 className="font-brush text-2xl sm:text-3xl text-brand-ink">
                  Find Your Pet
                </h3>
                <p className="mt-1 text-stone-100 font-medium text-sm sm:text-base">
                  • Select pet from our Mangaluru adoption list
                </p>
              </li>
              <li className="relative">
                <span className="absolute -left-[43px] top-1 h-5 w-5 rounded-full bg-brand-ink" />
                <h3 className="font-brush text-2xl sm:text-3xl text-brand-ink">
                  Know Your Pet
                </h3>
                <p className="mt-1 text-stone-100 font-medium text-sm sm:text-base">
                  • Schedule a visit — phone &amp; WhatsApp unlock after approval
                </p>
              </li>
              <li className="relative">
                <span className="absolute -left-[43px] top-1 h-5 w-5 rounded-full bg-brand-ink" />
                <h3 className="font-brush text-2xl sm:text-3xl text-brand-ink">
                  Take Your Pet Home
                </h3>
                <p className="mt-1 text-stone-100 font-medium text-sm sm:text-base">
                  • Meet safely in person and adopt for free
                </p>
              </li>
            </ol>
          </div>

          <div className="md:col-span-5 min-h-[280px] sm:min-h-[380px] relative overflow-hidden">
            <img
              src="/assets/how-it-works-cat.webp"
              alt="Person high-fiving a cat's paw"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Featured / recent pets */}
      <section className="max-w-5xl mx-auto px-4 py-12 sm:py-16">
        <div className="flex items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-brand-ink">
              Pets waiting for a home
            </h2>
            <p className="text-sm text-stone-600 mt-1">
              Recently listed in Mangaluru
            </p>
          </div>
          <Link
            to="/browse"
            className="text-sm font-bold text-brand-blue hover:underline shrink-0"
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
          <div className="rounded-3xl bg-white border border-stone-200 p-8 text-center shadow-sm">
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

      {/* Our Story section matching Figma About.png */}
      <section className="relative bg-brand-ink text-white overflow-hidden">
        <img
          src="/assets/about-dog.webp"
          alt="Moody portrait of a rescue dog looking up"
          className="absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/55 to-black/75"
        />
        <div className="relative max-w-3xl mx-auto px-6 py-16 sm:py-20 text-center space-y-6">
          <h2 className="font-sans text-3xl sm:text-5xl font-semibold tracking-tight">
            <span className="text-brand-coral">Our </span>
            <span className="text-brand-periwinkle">Story</span>
          </h2>
          <p className="text-stone-200 text-base sm:text-lg leading-relaxed">
            PawsConnect was built to move pets safely from people who can no
            longer keep them to loving homes — without scattered social media
            posts, resellers, or scams.
          </p>
          <p className="text-stone-300 text-sm sm:text-base leading-relaxed">
            Every account is phone-verified, prices and fees are blocked
            automatically, and phone numbers are shared only after a visit
            request is approved.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <Link
              to="/safety"
              className="inline-flex items-center gap-2 rounded-full bg-white text-brand-ink px-6 py-2.5 text-sm font-bold hover:bg-stone-100"
            >
              <ShieldCheck className="h-4 w-4 text-brand-green" />
              Read Safety Guide
            </Link>
            <Link
              to="/browse"
              className="inline-flex items-center gap-2 rounded-full bg-brand-gold text-brand-ink px-6 py-2.5 text-sm font-bold hover:bg-yellow-300"
            >
              <HeartHandshake className="h-4 w-4" />
              Browse Mangaluru Pets
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
