import { Link } from 'react-router-dom';
import { formatPetAge } from '@pawsconnect/shared';
import { MapPin, PawPrint } from 'lucide-react';
import type { PetSummary } from '../lib/api';

export function PetCard({ pet }: { pet: PetSummary }): JSX.Element {
  const locationText = pet.area ? `${pet.area}, ${pet.city}` : pet.city;

  return (
    <Link
      to={`/pets/${pet.id}`}
      className="group relative block aspect-[4/3] rounded-[26px] overflow-hidden border border-stone-900/20 shadow-md hover:shadow-xl transition-all bg-stone-800"
    >
      {pet.firstPhotoUrl ? (
        <img
          src={pet.firstPhotoUrl}
          alt={`${pet.name} — ${pet.type}`}
          loading="lazy"
          className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
      ) : (
        <div className="h-full w-full flex items-center justify-center bg-stone-700 text-stone-400">
          <PawPrint className="h-12 w-12" />
        </div>
      )}

      {/* Atmospheric bottom gradient matching Figma Services Dogs/Cats cards */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/15"
      />

      <span
        className={`absolute top-3 left-3 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider shadow ${
          pet.status === 'reserved'
            ? 'bg-brand-gold text-brand-ink'
            : 'bg-brand-green text-white'
        }`}
      >
        {pet.status}
      </span>

      <span className="absolute top-3 right-3 rounded-full bg-black/55 backdrop-blur-sm text-white px-2.5 py-0.5 text-[11px] font-semibold capitalize border border-white/15">
        {pet.type}
      </span>

      <div className="absolute inset-x-0 bottom-0 p-4 text-white">
        <h3 className="font-serif text-xl sm:text-2xl font-bold leading-tight truncate drop-shadow">
          {pet.name}
        </h3>
        <div className="mt-0.5 flex items-center justify-between gap-2 text-xs text-stone-200 font-medium">
          <span className="truncate">
            {formatPetAge(pet.ageMonths)}
            {pet.breed ? ` · ${pet.breed}` : ''}
          </span>
          <span className="inline-flex items-center gap-1 shrink-0 text-stone-300">
            <MapPin className="h-3 w-3 text-brand-orange" />
            <span className="truncate max-w-[110px]">{locationText}</span>
          </span>
        </div>
      </div>
    </Link>
  );
}
