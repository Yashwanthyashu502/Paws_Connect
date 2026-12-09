import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import {
  SUPPORTED_CITIES,
  UpdateProfileSchema,
  type SupportedCity,
} from '@pawsconnect/shared';
import {
  Award,
  HeartHandshake,
  ListChecks,
  LogOut,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { api, ApiClientError } from '../lib/api';
import { useAuth } from '../lib/auth';

export function ProfilePage(): JSX.Element {
  const navigate = useNavigate();
  const { user, setUserCache, logout } = useAuth();

  const [name, setName] = useState(user?.name ?? '');
  const [city, setCity] = useState<SupportedCity>(
    (user?.city as SupportedCity) ?? 'Mangaluru',
  );
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const { data: myPets } = useQuery({
    queryKey: ['my-pets'],
    queryFn: () => api.getMyPets(),
  });

  const adoptedPets =
    myPets?.items.filter((p) => p.status === 'adopted') ?? [];

  async function handleSave(e: FormEvent): Promise<void> {
    e.preventDefault();
    setError(null);
    setMessage(null);
    const parsed = UpdateProfileSchema.safeParse({ name, city });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid profile details.');
      return;
    }

    setSaving(true);
    try {
      const res = await api.updateMe(parsed.data);
      setUserCache(res.user);
      setMessage('Profile updated.');
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Could not update profile.',
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout(): Promise<void> {
    await logout();
    navigate('/', { replace: true });
  }

  async function handleDeleteAccount(): Promise<void> {
    setError(null);
    try {
      await api.deleteMe();
      setUserCache(null);
      navigate('/', { replace: true });
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Could not delete account.',
      );
    }
  }

  return (
    <main className="max-w-2xl mx-auto px-4 py-6 sm:py-8 space-y-6">
      <div className="rounded-3xl bg-white border border-stone-200 p-6 shadow-sm space-y-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">
            Your Profile
          </h1>
          <p className="text-sm text-stone-600">
            Verified phone: <strong>{user?.phone}</strong>
          </p>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="profile-name"
                className="block text-sm font-medium mb-1"
              >
                Name
              </label>
              <input
                id="profile-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2"
                required
              />
            </div>

            <div>
              <label
                htmlFor="profile-city"
                className="block text-sm font-medium mb-1"
              >
                City
              </label>
              <select
                id="profile-city"
                value={city}
                onChange={(e) => setCity(e.target.value as SupportedCity)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 bg-white"
              >
                {SUPPORTED_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {message && (
            <p className="text-sm font-medium text-green-700">{message}</p>
          )}
          {error && (
            <p role="alert" className="text-sm font-medium text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="rounded-full bg-brand-ink hover:bg-stone-800 px-6 py-2.5 text-sm font-semibold text-white"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>

      {/* Quick navigation links */}
      <div className="grid sm:grid-cols-3 gap-3">
        <Link
          to="/my-listings"
          className="flex items-center gap-3 rounded-2xl bg-white border border-stone-200 p-4 hover:shadow-sm"
        >
          <ListChecks className="h-5 w-5 text-brand-orange shrink-0" />
          <span className="font-semibold text-sm">My Listings</span>
        </Link>
        <Link
          to="/my-requests"
          className="flex items-center gap-3 rounded-2xl bg-white border border-stone-200 p-4 hover:shadow-sm"
        >
          <HeartHandshake className="h-5 w-5 text-brand-blue shrink-0" />
          <span className="font-semibold text-sm">My Requests</span>
        </Link>
        <Link
          to="/safety"
          className="flex items-center gap-3 rounded-2xl bg-white border border-stone-200 p-4 hover:shadow-sm"
        >
          <ShieldCheck className="h-5 w-5 text-brand-green shrink-0" />
          <span className="font-semibold text-sm">Safety Guide</span>
        </Link>
      </div>

      {/* Found a home showcase (PRD 5.7) */}
      {adoptedPets.length > 0 && (
        <section className="rounded-3xl bg-white border border-stone-200 p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <Award className="h-5 w-5 text-brand-gold" />
            <h2 className="font-display text-xl font-bold">Found a home</h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {adoptedPets.map((pet) => (
              <div
                key={pet.id}
                className="rounded-2xl bg-stone-50 border border-stone-200 overflow-hidden"
              >
                {pet.firstPhotoUrl && (
                  <img
                    src={pet.firstPhotoUrl}
                    alt={`${pet.name} — ${pet.type}`}
                    className="aspect-[4/3] w-full object-cover"
                  />
                )}
                <div className="p-2.5">
                  <p className="font-semibold text-sm">{pet.name}</p>
                  <p className="text-xs text-green-700 font-medium">Adopted</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Account actions */}
      <div className="rounded-3xl bg-white border border-stone-200 p-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 rounded-full border border-stone-300 px-5 py-2 text-sm font-semibold hover:bg-stone-50"
        >
          <LogOut className="h-4 w-4" />
          Log out
        </button>

        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="inline-flex items-center gap-2 text-sm font-semibold text-red-700 hover:underline"
          >
            <Trash2 className="h-4 w-4" />
            Delete account
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-xs text-stone-600">
              Removes active listings:
            </span>
            <button
              type="button"
              onClick={handleDeleteAccount}
              className="rounded-full bg-red-600 text-white px-4 py-1.5 text-xs font-semibold"
            >
              Confirm Delete
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="text-xs text-stone-600 underline"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
