import { AlertTriangle, CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

export function SafetyGuidePage(): JSX.Element {
  return (
    <main className="max-w-3xl mx-auto px-4 py-8">
      <div className="rounded-3xl bg-white border border-stone-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-green/10 text-brand-green">
            <ShieldCheck className="h-6 w-6" />
          </span>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">
              PawsConnect Safety Guide
            </h1>
            <p className="text-sm text-stone-600">
              How we keep pets, listers, and adopters safe in Mangaluru.
            </p>
          </div>
        </div>

        <ul className="space-y-4">
          <li className="flex gap-3 rounded-2xl bg-stone-50 p-4 border border-stone-200">
            <CheckCircle2 className="h-5 w-5 text-brand-green shrink-0 mt-0.5" />
            <div>
              <h2 className="font-semibold">
                Never pay any &ldquo;fee&rdquo; upfront
              </h2>
              <p className="text-sm text-stone-600 mt-0.5">
                Rehoming and adoption on PawsConnect is 100% free. Do not send
                money for transport, booking, or registration. Report any
                listing asking for money right away.
              </p>
            </div>
          </li>

          <li className="flex gap-3 rounded-2xl bg-stone-50 p-4 border border-stone-200">
            <CheckCircle2 className="h-5 w-5 text-brand-blue shrink-0 mt-0.5" />
            <div>
              <h2 className="font-semibold">
                Meet in daytime &amp; visit the pet&apos;s current home
              </h2>
              <p className="text-sm text-stone-600 mt-0.5">
                Whenever possible, meet during daylight hours, bring a family
                member or friend, and observe the pet in a calm environment.
              </p>
            </div>
          </li>

          <li className="flex gap-3 rounded-2xl bg-stone-50 p-4 border border-stone-200">
            <CheckCircle2 className="h-5 w-5 text-brand-orange shrink-0 mt-0.5" />
            <div>
              <h2 className="font-semibold">Ask for vaccination records</h2>
              <p className="text-sm text-stone-600 mt-0.5">
                Request the pet&apos;s vaccination card and vet history during
                your visit so you know what shots or boosters are due next.
              </p>
            </div>
          </li>

          <li className="flex gap-3 rounded-2xl bg-stone-50 p-4 border border-stone-200">
            <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h2 className="font-semibold">
                Trust your instincts; report anything odd
              </h2>
              <p className="text-sm text-stone-600 mt-0.5">
                Use the Report button on any listing if something feels off.
                Listings with 3 reports are automatically hidden until reviewed.
              </p>
            </div>
          </li>

          <li className="flex gap-3 rounded-2xl bg-stone-50 p-4 border border-stone-200">
            <Lock className="h-5 w-5 text-stone-700 shrink-0 mt-0.5" />
            <div>
              <h2 className="font-semibold">Protect your privacy</h2>
              <p className="text-sm text-stone-600 mt-0.5">
                Your phone number is only shared after you approve a visit
                request. Avoid uploading photos that show house numbers, IDs, or
                children&apos;s faces.
              </p>
            </div>
          </li>
        </ul>

        <div className="pt-2 flex flex-wrap gap-3">
          <Link
            to="/browse"
            className="rounded-full bg-brand-ink px-5 py-2.5 text-sm font-semibold text-white"
          >
            Browse Pets
          </Link>
          <Link
            to="/list"
            className="rounded-full border border-stone-300 px-5 py-2.5 text-sm font-semibold"
          >
            List a Pet
          </Link>
        </div>
      </div>
    </main>
  );
}
