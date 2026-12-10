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
  Pencil,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { api, ApiClientError, resolvePhotoUrl } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useDocumentTitle } from '../lib/useDocumentTitle';

export function ProfilePage(): JSX.Element {
  useDocumentTitle('Your Profile | PawsConnect');

  const navigate = useNavigate();
  const { user, setUserCache, logout } = useAuth();

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name ?? '');
  const [city, setCity] = useState<SupportedCity>(
    (user?.city as SupportedCity) ?? 'Mangaluru',
  );
  const [phone, setPhone] = useState(user?.phone?.replace(/^\+91/, '') ?? '');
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
    const parsed = UpdateProfileSchema.safeParse({ name, city, phone });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid profile details.');
      return;
    }

    setSaving(true);
    try {
      const res = await api.updateMe(parsed.data);
      setUserCache(res.user);
      setMessage('Profile updated.');
      setEditing(false);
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
    <main className="max-w-3xl mx-auto px-4 py-6 sm:py-10 space-y-6">
      {/* Profile Summary Card */}
      <section className="rounded-3xl bg-white border border-stone-200 p-6 sm:p-8 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img
              src="/assets/profile-mascot.webp"
              alt="Profile mascot"
              className="h-20 w-20 rounded-full object-cover border-2 border-stone-200 bg-stone-100 shrink-0"
            />
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-stone-900">
                {user?.name ?? 'PawsConnect Member'}
              </h1>
              <p className="text-sm text-stone-600 mt-0.5">
                {user?.city ?? 'Mangaluru'}
                {user?.email ? ` · ${user.email}` : ''}
              </p>
              {user?.phone && (
                <p className="text-xs text-stone-500 mt-0.5">
                  Mobile: {user.phone} (shared only after approval)
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white hover:bg-stone-50 px-4 py-2 text-xs font-bold text-stone-800"
          >
            <Pencil className="h-3.5 w-3.5" />
            {editing ? 'Close Edit' : 'Edit Profile'}
          </button>
        </div>

        {message && (
          <p className="mt-4 text-sm font-semibold text-green-700">{message}</p>
        )}

        {editing && (
          <form
            onSubmit={handleSave}
            noValidate
            className="mt-6 pt-6 border-t border-stone-200 space-y-4"
          >
            <div className="grid sm:grid-cols-3 gap-4">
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

              <div>
                <label
                  htmlFor="profile-phone"
                  className="block text-sm font-medium mb-1"
                >
                  Mobile (+91)
                </label>
                <input
                  id="profile-phone"
                  type="tel"
                  inputMode="numeric"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2"
                  required
                />
              </div>
            </div>

            {error && (
              <p role="alert" className="text-sm font-medium text-red-600">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="rounded-full bg-stone-900 hover:bg-stone-800 px-6 py-2 text-sm font-semibold text-white"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        )}
      </section>

      {/* Quick navigation links */}
      <div className="grid sm:grid-cols-3 gap-3">
        <Link
          to="/my-listings"
          className="flex items-center gap-3 rounded-2xl bg-white border border-stone-200 p-4 hover:shadow-sm transition-shadow"
        >
          <ListChecks className="h-5 w-5 text-[#F97316] shrink-0" />
          <span className="font-semibold text-sm">My Listings</span>
        </Link>
        <Link
          to="/my-requests"
          className="flex items-center gap-3 rounded-2xl bg-white border border-stone-200 p-4 hover:shadow-sm transition-shadow"
        >
          <HeartHandshake className="h-5 w-5 text-[#2589FF] shrink-0" />
          <span className="font-semibold text-sm">My Requests</span>
        </Link>
        <Link
          to="/safety"
          className="flex items-center gap-3 rounded-2xl bg-white border border-stone-200 p-4 hover:shadow-sm transition-shadow"
        >
          <ShieldCheck className="h-5 w-5 text-[#22C55E] shrink-0" />
          <span className="font-semibold text-sm">Safety Guide</span>
        </Link>
      </div>

      {/* Found a home showcase (PRD 5.7) */}
      {adoptedPets.length > 0 && (
        <section className="rounded-3xl bg-white border border-stone-200 p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <Award className="h-5 w-5 text-[#FACC15]" />
            <h2 className="font-display text-xl font-bold">Found a home</h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {adoptedPets.map((pet) => {
              const photoUrl = resolvePhotoUrl(pet.firstPhotoUrl);
              return (
                <div
                  key={pet.id}
                  className="rounded-2xl bg-stone-50 border border-stone-200 overflow-hidden"
                >
                  {photoUrl && (
                    <img
                      src={photoUrl}
                      alt={`${pet.name} — ${pet.type}`}
                      className="aspect-[4/3] w-full object-cover"
                    />
                  )}
                  <div className="p-2.5">
                    <p className="font-semibold text-sm">{pet.name}</p>
                    <p className="text-xs text-green-700 font-semibold">
                      Adopted
                    </p>
                  </div>
                </div>
              );
            })}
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
