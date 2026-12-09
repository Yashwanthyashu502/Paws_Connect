import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  HeartHandshake,
  Home,
  PlusCircle,
  Search,
  ShieldCheck,
  UserCircle2,
} from 'lucide-react';
import { useAuth } from '../lib/auth';

export function Layout(): JSX.Element {
  const { user } = useAuth();

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `text-xs tracking-[0.2em] uppercase font-medium transition-colors ${
      isActive ? 'text-brand-gold' : 'text-stone-200 hover:text-white'
    }`;

  const mobileNavClass = ({ isActive }: { isActive: boolean }) =>
    `flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-medium ${
      isActive ? 'text-brand-orange' : 'text-stone-600'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-brand-cream text-brand-ink pb-16 md:pb-0">
      <header className="sticky top-0 z-30 bg-brand-ink/90 backdrop-blur-md border-b border-white/10 text-white">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <img
              src="/assets/paws-cat-logo.webp"
              alt="PawsConnect"
              className="h-9 w-9 rounded-full object-cover border border-white/20"
            />
            <span className="font-display text-lg font-bold tracking-tight">
              <span className="text-brand-blue">Paws</span>
              <span className="text-brand-orange">Connect</span>
            </span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7"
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
              Safety
            </NavLink>
            {user && (
              <>
                <NavLink to="/my-listings" className={navClass}>
                  My Listings
                </NavLink>
                <NavLink to="/my-requests" className={navClass}>
                  Requests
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
              aria-label={user ? 'Open profile' : 'Log in'}
              className="inline-flex items-center gap-2 rounded-full bg-white/10 hover:bg-white/20 px-3 py-1.5 text-sm font-medium text-white border border-white/20 transition-colors"
            >
              {user ? (
                <img
                  src="/assets/profile-mascot.webp"
                  alt=""
                  className="h-5 w-5 rounded-full object-cover"
                />
              ) : (
                <UserCircle2 className="h-4 w-4 text-brand-gold" />
              )}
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
