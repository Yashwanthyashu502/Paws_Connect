import { useState } from 'react';
import { MessageCircle, Phone } from 'lucide-react';
import { api, ApiClientError, type ApprovedContact } from '../lib/api';

export function ApprovedContactButtons({
  requestId,
  label,
}: {
  requestId: string;
  label?: string;
}): JSX.Element {
  const [contact, setContact] = useState<ApprovedContact | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function revealContact(): Promise<void> {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getApprovedContact(requestId);
      setContact(res);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Could not load contact details.',
      );
    } finally {
      setLoading(false);
    }
  }

  if (!contact) {
    return (
      <div>
        <button
          type="button"
          onClick={revealContact}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-full bg-brand-green hover:bg-green-600 text-white px-4 py-1.5 text-xs font-semibold"
        >
          <Phone className="h-3.5 w-3.5" />
          {loading ? 'Loading...' : label ?? 'View Phone & WhatsApp'}
        </button>
        {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <a
        href={`tel:${contact.phone}`}
        className="inline-flex items-center gap-1.5 rounded-full bg-brand-ink text-white px-3.5 py-1.5 text-xs font-semibold"
      >
        <Phone className="h-3.5 w-3.5" />
        Call {contact.phone}
      </a>
      <a
        href={contact.whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 rounded-full bg-brand-green text-white px-3.5 py-1.5 text-xs font-semibold"
      >
        <MessageCircle className="h-3.5 w-3.5" />
        WhatsApp
      </a>
    </div>
  );
}
