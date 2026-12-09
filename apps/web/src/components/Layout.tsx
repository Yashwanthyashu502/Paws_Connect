import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  HeartHandshake,
  Home,
  PawPrint,
  PlusCircle,
  Search,
  ShieldCheck,
  UserCircle2,
} from 'lucide-react';
import { useAuth } from '../lib/auth';

export function Layout(): JSX.Element {
  const { user } = useAuth();

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-brand-gold' : 'text-stone-200 hover:text-white'
    }`;

  const mobileNavClass = ({ isActive }: { isActive: boolean }) =>
    `flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-medium ${
      isActive ? 'text-brand-orange' : 'text-stone-600'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-brand-cream text-brand-ink pb-16 md:pb-0">
      <header className="sticky top-0 z-30 bg-brand-ink/95 backdrop-blur border-b border-stone-800 text-white">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-stone-800 border border-stone-700">
              <PawPrint className="h-4 w-4 text-brand-orange" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight">
              <span className="text-brand-blue">Paws</span>
              <span className="text-brand-orange">Connect</span>
            </span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6"
          >
            <NavLink to="/" end className={navClass}>
              Home
            </NavLink>
            <NavLink to="/browse" className={navClass}>
              Browse
            </NavLink>
            <NavLink to="/list" className={navClass}>
              List a Pet
            </NavLink>
            <NavLink to="/safety" className={navClass}>
              Safety Guide
            </NavLink>
            {user && (
              <>
                <NavLink to="/my-listings" className={navClass}>
                  My Listings
                </NavLink>
                <NavLink to="/my-requests" className={navClass}>
                  My Requests
                </NavLink>
              </>
            )}
            {user?.role === 'admin' && (
              <NavLink to="/admin" className={navClass}>
                Admin
              </NavLink>
            )}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              to={user ? '/profile' : '/login'}
              className="inline-flex items-center gap-1.5 rounded-full bg-stone-800 hover:bg-stone-700 px-3 py-1.5 text-sm font-medium text-white border border-stone-700"
            >
              <UserCircle2 className="h-4 w-4 text-brand-gold" />
              <span>{user ? user.name?.split(' ')[0] ?? 'Profile' : 'Log in'}</span>
            </Link>
          </div>
        </div>
      </header>

      <div className="flex-1">
        <Outlet />
      </div>

      <footer className="hidden md:block border-t border-stone-200 bg-white py-6 text-sm text-stone-600">
        <div className="max-w-5xl mx-auto px-4 flex flex-wrap items-center justify-between gap-4">
          <p>
            PawsConnect Mangaluru — Free pet rehoming &amp; adoption. Pets are
            never sold here.
          </p>
          <div className="flex items-center gap-4">
            <Link to="/safety" className="hover:text-brand-ink underline">
              Safety Guide
            </Link>
            <Link to="/browse" className="hover:text-brand-ink underline">
              Browse Pets
            </Link>
          </div>
        </div>
      </footer>

      <nav
        aria-label="Mobile bottom navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-stone-200 grid grid-cols-5"
      >
        <NavLink to="/" end className={mobileNavClass}>
          <Home className="h-5 w-5" />
          <span>Home</span>
        </NavLink>
        <NavLink to="/browse" className={mobileNavClass}>
          <Search className="h-5 w-5" />
          <span>Browse</span>
        </NavLink>
        <NavLink to="/list" className={mobileNavClass}>
          <PlusCircle className="h-5 w-5" />
          <span>List</span>
        </NavLink>
        <NavLink
          to={user ? '/my-requests' : '/safety'}
          className={mobileNavClass}
        >
          {user ? (
            <>
              <HeartHandshake className="h-5 w-5" />
              <span>Requests</span>
            </>
          ) : (
            <>
              <ShieldCheck className="h-5 w-5" />
              <span>Safety</span>
            </>
          )}
        </NavLink>
        <NavLink to={user ? '/profile' : '/login'} className={mobileNavClass}>
          <UserCircle2 className="h-5 w-5" />
          <span>{user ? 'Profile' : 'Log in'}</span>
        </NavLink>
      </nav>
    </div>
  );
}
