import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/auth';

export function RequireAuth({
  children,
  requireAdmin = false,
}: {
  children: JSX.Element;
  requireAdmin?: boolean;
}): JSX.Element {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto p-6 text-center text-stone-500">
        Loading...
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`}
        replace
      />
    );
  }

  if (requireAdmin && user.role !== 'admin') {
    return (
      <div className="max-w-xl mx-auto p-6 text-center">
        <h1 className="font-display text-2xl font-bold">Access denied</h1>
        <p className="mt-2 text-stone-600">
          This page is only available to PawsConnect admins.
        </p>
      </div>
    );
  }

  return children;
}
