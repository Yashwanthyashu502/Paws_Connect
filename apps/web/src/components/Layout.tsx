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
    `text-sm font-semibold transition-colors px-3 py-1.5 rounded-full ${
      isActive
        ? 'bg-stone-900 text-white'
        : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
    }`;

  const mobileNavClass = ({ isActive }: { isActive: boolean }) =>
    `flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-semibold ${
      isActive ? 'text-[#F97316]' : 'text-stone-500'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F4] text-stone-900 pb-16 md:pb-0">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-stone-200">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <img
              src="/assets/paws-cat-logo.webp"
              alt="PawsConnect"
              className="h-9 w-9 rounded-full object-cover border border-stone-200"
            />
            <span className="font-display text-xl font-bold tracking-tight">
              <span className="text-[#2589FF]">Paws</span>
              <span className="text-[#F97316]">Connect</span>
            </span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-1"
          >
            <NavLink to="/" end className={navClass}>
              Home
            </NavLink>
            <NavLink to="/browse" className={navClass}>
              Browse Pets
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
              aria-label={user ? 'Open profile' : 'Log in'}
              className="inline-flex items-center gap-2 rounded-full bg-stone-900 hover:bg-stone-800 px-3.5 py-1.5 text-sm font-semibold text-white transition-colors"
            >
              {user ? (
                <img
                  src="/assets/profile-mascot.webp"
                  alt=""
                  className="h-5 w-5 rounded-full object-cover"
                />
              ) : (
                <UserCircle2 className="h-4 w-4 text-[#FACC15]" />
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
        <div className="max-w-6xl mx-auto px-4 flex flex-wrap items-center justify-between gap-4">
          <p>
            PawsConnect Mangaluru — Free pet rehoming &amp; adoption. Pets are
            never sold here.
          </p>
          <div className="flex items-center gap-5 font-medium">
            <Link to="/browse" className="hover:text-stone-900">
              Browse Pets
            </Link>
            <Link to="/list" className="hover:text-stone-900">
              List a Pet
            </Link>
            <Link to="/safety" className="hover:text-stone-900">
              Safety Guide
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
