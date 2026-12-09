import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';

function HomePlaceholder(): JSX.Element {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-brand-ink text-white">
      <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-tight">
        <span className="text-brand-blue">Adopt.</span>{' '}
        <span className="text-brand-orange">Don&apos;t Buy.</span>
      </h1>
      <p className="mt-4 max-w-md text-stone-300">
        Free pet rehoming and adoption in Mangaluru. Verified owners, zero fees.
      </p>
      <div className="mt-8 flex flex-wrap gap-3 justify-center">
        <Link
          to="/browse"
          className="rounded-full bg-brand-gold px-6 py-3 font-semibold text-brand-ink"
        >
          Browse Pets
        </Link>
        <Link
          to="/list"
          className="rounded-full bg-brand-green px-6 py-3 font-semibold text-white"
        >
          List a Pet
        </Link>
      </div>
    </main>
  );
}

export function App(): JSX.Element {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="*" element={<HomePlaceholder />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
