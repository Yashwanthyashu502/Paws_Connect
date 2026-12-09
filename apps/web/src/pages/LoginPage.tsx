import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  RequestOtpSchema,
  SUPPORTED_CITIES,
  UpdateProfileSchema,
  VerifyOtpSchema,
  type SupportedCity,
} from '@pawsconnect/shared';
import { KeyRound, Phone, UserCheck } from 'lucide-react';
import { api, ApiClientError } from '../lib/api';
import { useAuth } from '../lib/auth';

type LoginStep = 'phone' | 'otp' | 'onboarding';

export function LoginPage(): JSX.Element {
  const [searchParams] = useSearchParams();
  const nextPath = searchParams.get('next') || '/browse';
  const navigate = useNavigate();
  const { setUserCache } = useAuth();

  const [step, setStep] = useState<LoginStep>('phone');
  const [phoneInput, setPhoneInput] = useState('');
  const [normalizedPhone, setNormalizedPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [name, setName] = useState('');
  const [city, setCity] = useState<SupportedCity>('Mangaluru');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleRequestOtp(e: FormEvent): Promise<void> {
    e.preventDefault();
    setError(null);
    const parsed = RequestOtpSchema.safeParse({ phone: phoneInput });
    if (!parsed.success) {
      setError(
        parsed.error.issues[0]?.message ??
          'Enter a valid 10-digit Indian mobile number.',
      );
      return;
    }

    setSubmitting(true);
    try {
      await api.requestOtp(parsed.data.phone);
      setNormalizedPhone(parsed.data.phone);
      setStep('otp');
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Could not send OTP. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyOtp(e: FormEvent): Promise<void> {
    e.preventDefault();
    setError(null);
    const parsed = VerifyOtpSchema.safeParse({
      phone: normalizedPhone,
      code: otpCode,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Enter the 6-digit OTP.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.verifyOtp(parsed.data.phone, parsed.data.code);
      setUserCache(res.user);
      if (res.needsOnboarding) {
        setStep('onboarding');
      } else {
        navigate(nextPath, { replace: true });
      }
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Could not verify OTP. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveOnboarding(e: FormEvent): Promise<void> {
    e.preventDefault();
    setError(null);
    const parsed = UpdateProfileSchema.safeParse({ name, city });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Check your name and city.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.updateMe(parsed.data);
      setUserCache(res.user);
      navigate(nextPath, { replace: true });
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Could not save profile.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="max-w-md mx-auto px-4 py-10">
      <div className="rounded-3xl bg-white border border-stone-200 shadow-sm p-6 sm:p-8">
        {step === 'phone' && (
          <form onSubmit={handleRequestOtp} className="space-y-5">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-blue/10 text-brand-blue">
              <Phone className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold">
                Sign in with your phone
              </h1>
              <p className="mt-1 text-sm text-stone-600">
                We verify every member via mobile OTP to keep pets safe. Your
                number stays private until you approve a visit.
              </p>
            </div>

            <div>
              <label
                htmlFor="phone-input"
                className="block text-sm font-medium text-stone-700 mb-1.5"
              >
                Indian Mobile Number
              </label>
              <div className="flex items-center rounded-xl border border-stone-300 focus-within:border-brand-blue focus-within:ring-2 focus-within:ring-brand-blue/20 overflow-hidden">
                <span className="px-3 py-2.5 bg-stone-100 text-stone-600 text-sm font-medium border-r border-stone-300">
                  +91
                </span>
                <input
                  id="phone-input"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  placeholder="9876543210"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  className="w-full px-3 py-2.5 text-base outline-none"
                  required
                />
              </div>
            </div>

            {error && (
              <p role="alert" className="text-sm text-red-600 font-medium">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-brand-ink hover:bg-stone-800 disabled:opacity-60 py-3 text-white font-semibold transition-colors"
            >
              {submitting ? 'Sending OTP...' : 'Send OTP'}
            </button>
          </form>
        )}

        {step === 'otp' && (
          <form onSubmit={handleVerifyOtp} className="space-y-5">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-orange/10 text-brand-orange">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold">Enter OTP</h1>
              <p className="mt-1 text-sm text-stone-600">
                Enter the 6-digit code sent to{' '}
                <span className="font-semibold text-brand-ink">
                  {normalizedPhone}
                </span>
                . Expires in 5 minutes.
              </p>
            </div>

            <div>
              <label
                htmlFor="otp-input"
                className="block text-sm font-medium text-stone-700 mb-1.5"
              >
                6-digit OTP
              </label>
              <input
                id="otp-input"
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="123456"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-center text-xl tracking-[0.35em] font-semibold outline-none focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20"
                required
              />
            </div>

            {error && (
              <p role="alert" className="text-sm text-red-600 font-medium">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-brand-green hover:bg-green-600 disabled:opacity-60 py-3 text-white font-semibold transition-colors"
            >
              {submitting ? 'Verifying...' : 'Verify & Continue'}
            </button>

            <button
              type="button"
              onClick={() => {
                setOtpCode('');
                setError(null);
                setStep('phone');
              }}
              className="w-full text-sm text-stone-600 hover:text-brand-ink underline"
            >
              Change phone number
            </button>
          </form>
        )}

        {step === 'onboarding' && (
          <form onSubmit={handleSaveOnboarding} className="space-y-5">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-green/10 text-brand-green">
              <UserCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold">
                Complete your profile
              </h1>
              <p className="mt-1 text-sm text-stone-600">
                Only your first name and city are shown on listings or visit
                requests.
              </p>
            </div>

            <div>
              <label
                htmlFor="onboard-name"
                className="block text-sm font-medium text-stone-700 mb-1.5"
              >
                Your Name
              </label>
              <input
                id="onboard-name"
                type="text"
                placeholder="e.g. Yashwanth S"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 outline-none focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20"
                required
              />
            </div>

            <div>
              <label
                htmlFor="onboard-city"
                className="block text-sm font-medium text-stone-700 mb-1.5"
              >
                City
              </label>
              <select
                id="onboard-city"
                value={city}
                onChange={(e) => setCity(e.target.value as SupportedCity)}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 bg-white outline-none focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20"
              >
                {SUPPORTED_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {error && (
              <p role="alert" className="text-sm text-red-600 font-medium">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-brand-green hover:bg-green-600 disabled:opacity-60 py-3 text-white font-semibold"
            >
              {submitting ? 'Saving...' : 'Finish Setup'}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
