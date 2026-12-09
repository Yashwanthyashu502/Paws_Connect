import { Link } from 'react-router-dom';
import { formatPetAge } from '@pawsconnect/shared';
import { MapPin, PawPrint } from 'lucide-react';
import type { PetSummary } from '../lib/api';

export function PetCard({ pet }: { pet: PetSummary }): JSX.Element {
  const locationText = pet.area ? `${pet.area}, ${pet.city}` : pet.city;

  return (
    <Link
      to={`/pets/${pet.id}`}
      className="group block rounded-2xl overflow-hidden bg-white border border-stone-200 shadow-sm hover:shadow-md transition-shadow"
    >
      <div className="relative aspect-[4/3] bg-stone-200 overflow-hidden">
        {pet.firstPhotoUrl ? (
          <img
            src={pet.firstPhotoUrl}
            alt={`${pet.name} — ${pet.type}`}
            loading="lazy"
            className="h-full w-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
          />
        ) : (
          <div className="h-full w-full flex items-center justify-center bg-stone-100 text-stone-400">
            <PawPrint className="h-10 w-10" />
          </div>
        )}

        <span
          className={`absolute top-2.5 left-2.5 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize shadow-sm ${
            pet.status === 'reserved'
              ? 'bg-brand-gold text-brand-ink'
              : 'bg-brand-green text-white'
          }`}
        >
          {pet.status}
        </span>

        <span className="absolute top-2.5 right-2.5 rounded-full bg-brand-ink/75 text-white px-2.5 py-0.5 text-xs font-medium capitalize">
          {pet.type}
        </span>
      </div>

      <div className="p-3.5">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="font-display text-lg font-bold text-brand-ink truncate">
            {pet.name}
          </h3>
          <span className="text-xs font-medium text-stone-600 shrink-0 capitalize">
            {pet.gender}
          </span>
        </div>

        <p className="mt-0.5 text-sm font-medium text-stone-700">
          {formatPetAge(pet.ageMonths)}
          {pet.breed ? ` · ${pet.breed}` : ''}
        </p>

        <p className="mt-1.5 flex items-center gap-1 text-xs text-stone-500 truncate">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-orange" />
          <span className="truncate">{locationText}</span>
        </p>
      </div>
    </Link>
  );
}
