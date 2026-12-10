import { useQuery } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, HeartHandshake, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PetCard } from '../components/PetCard';
import { api } from '../lib/api';
import { useDocumentTitle } from '../lib/useDocumentTitle';

export function HomePage(): JSX.Element {
  useDocumentTitle(
    "PawsConnect — Adopt. Don't Buy. | Free Pet Adoption in Mangaluru",
  );

  const { data } = useQuery({
    queryKey: ['pets', 'featured'],
    queryFn: () => api.browsePets({ page: 1 }),
  });

  const featuredPets = data?.items.slice(0, 6) ?? [];

  return (
    <div>
      {/* Hero section */}
      <section
        id="top"
        className="relative min-h-[75vh] sm:min-h-[82vh] flex items-center justify-center text-white overflow-hidden bg-[#1C1917]"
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
          <span className="inline-flex items-center gap-1.5 rounded-full bg-black/50 backdrop-blur-sm px-4 py-1 text-xs font-semibold tracking-wider uppercase text-[#FACC15] border border-white/20">
            Mangaluru · 100% Free Adoption &amp; Rehoming
          </span>

          <h1
            className="mt-6 font-display text-5xl sm:text-7xl font-bold leading-[1.02] tracking-tight"
            style={{ textShadow: '0 4px 18px rgba(0,0,0,0.65)' }}
          >
            <span className="text-[#2589FF] block">Adopt.</span>
            <span className="text-[#F97316] block mt-1">Don&apos;t Buy.</span>
          </h1>

          <p className="mt-6 max-w-lg text-sm sm:text-base text-stone-200 font-medium">
            Rehome a pet safely to a loving family in Mangaluru. Verified email
            accounts, always free, and contact details shared only after a visit
            request is approved.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3 w-full sm:w-auto">
            <Link
              to="/browse"
              className="w-full sm:w-auto rounded-full bg-[#FACC15] hover:bg-yellow-300 px-8 py-3.5 text-sm sm:text-base font-bold text-[#1C1917] shadow-lg transition-colors"
            >
              Browse Pets
            </Link>
            <Link
              to="/list"
              className="w-full sm:w-auto rounded-full bg-[#22C55E] hover:bg-green-500 px-8 py-3.5 text-sm sm:text-base font-bold text-white shadow-lg transition-colors"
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

      {/* How it works — tightened left spacing, edge-to-edge right photo, clean dots */}
      <section id="how-it-works" className="bg-[#8E7D7A]">
        <div className="grid md:grid-cols-2 items-stretch">
          <div className="flex justify-end px-6 sm:px-10 py-12 sm:py-16">
            <div className="w-full max-w-lg">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#1C1917]">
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

              <ol className="mt-8 relative border-l-[3px] border-[#1C1917] ml-3 space-y-8 pl-8">
                <li className="relative">
                  <span className="absolute -left-[43px] top-1 h-5 w-5 rounded-full bg-[#1C1917]" />
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-[#1C1917]">
                    Find Your Pet
                  </h3>
                  <p className="mt-1 text-stone-100 text-sm sm:text-base">
                    Select a pet from our Mangaluru adoption list
                  </p>
                </li>
                <li className="relative">
                  <span className="absolute -left-[43px] top-1 h-5 w-5 rounded-full bg-[#1C1917]" />
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-[#1C1917]">
                    Know Your Pet
                  </h3>
                  <p className="mt-1 text-stone-100 text-sm sm:text-base">
                    Request a visit — phone &amp; WhatsApp unlock after approval
                  </p>
                </li>
                <li className="relative">
                  <span className="absolute -left-[43px] top-1 h-5 w-5 rounded-full bg-[#1C1917]" />
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-[#1C1917]">
                    Take Your Pet Home
                  </h3>
                  <p className="mt-1 text-stone-100 text-sm sm:text-base">
                    Meet safely in person and adopt for free
                  </p>
                </li>
              </ol>
            </div>
          </div>

          <div className="min-h-[280px] sm:min-h-[380px] relative overflow-hidden">
            <img
              src="/assets/how-it-works-cat.webp"
              alt="Person high-fiving a cat's paw"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Featured / recent pets */}
      <section className="max-w-6xl mx-auto px-4 py-12 sm:py-16">
        <div className="flex items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1C1917]">
              Pets waiting for a home
            </h2>
            <p className="text-sm text-stone-600 mt-1">
              Recently listed in Mangaluru
            </p>
          </div>
          <Link
            to="/browse"
            className="text-sm font-bold text-[#2589FF] hover:underline shrink-0"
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
              className="mt-4 inline-flex rounded-full bg-[#22C55E] px-6 py-2.5 text-sm font-semibold text-white"
            >
              Post the first listing
            </Link>
          </div>
        )}
      </section>

      {/* Our Story section */}
      <section className="relative bg-[#1C1917] text-white overflow-hidden">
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
          <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight">
            <span className="text-[#2589FF]">Our </span>
            <span className="text-[#F97316]">Story</span>
          </h2>
          <p className="text-stone-200 text-base sm:text-lg leading-relaxed">
            PawsConnect was built to move pets safely from people who can no
            longer keep them to loving homes — without scattered social media
            posts, resellers, or scams.
          </p>
          <p className="text-stone-300 text-sm sm:text-base leading-relaxed">
            Every account is email-verified, prices and fees are blocked
            automatically, and phone numbers are shared only after a visit
            request is approved.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <Link
              to="/safety"
              className="inline-flex items-center gap-2 rounded-full bg-white text-[#1C1917] px-6 py-2.5 text-sm font-bold hover:bg-stone-100"
            >
              <ShieldCheck className="h-4 w-4 text-[#22C55E]" />
              Read Safety Guide
            </Link>
            <Link
              to="/browse"
              className="inline-flex items-center gap-2 rounded-full bg-[#FACC15] text-[#1C1917] px-6 py-2.5 text-sm font-bold hover:bg-yellow-300"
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
