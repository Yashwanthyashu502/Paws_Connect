import { Link } from 'react-router-dom';
import { formatPetAge } from '@pawsconnect/shared';
import { MapPin, PawPrint } from 'lucide-react';
import type { PetSummary } from '../lib/api';

export function PetCard({ pet }: { pet: PetSummary }): JSX.Element {
  const locationText = pet.area ? `${pet.area}, ${pet.city}` : pet.city;

  return (
    <Link
      to={`/pets/${pet.id}`}
      className="group flex flex-col rounded-2xl overflow-hidden bg-white border border-stone-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all"
    >
      <div className="relative aspect-[4/3] bg-stone-100 overflow-hidden">
        {pet.firstPhotoUrl ? (
          <img
            src={pet.firstPhotoUrl}
            alt={`${pet.name} — ${pet.type}`}
            loading="lazy"
            className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          />
        ) : (
          <div className="h-full w-full flex items-center justify-center text-stone-400">
            <PawPrint className="h-11 w-11" />
          </div>
        )}

        <span
          className={`absolute top-3 left-3 rounded-full px-2.5 py-0.5 text-xs font-bold capitalize shadow-sm ${
            pet.status === 'reserved'
              ? 'bg-[#FACC15] text-stone-900'
              : 'bg-[#22C55E] text-white'
          }`}
        >
          {pet.status}
        </span>

        <span className="absolute top-3 right-3 rounded-full bg-stone-900/80 text-white px-2.5 py-0.5 text-xs font-semibold capitalize">
          {pet.type}
        </span>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-2">
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-display text-lg font-bold text-stone-900 truncate">
              {pet.name}
            </h3>
            <span className="text-xs font-semibold text-stone-500 capitalize shrink-0">
              {pet.gender}
            </span>
          </div>

          <p className="mt-0.5 text-sm font-medium text-stone-700 truncate">
            {formatPetAge(pet.ageMonths)}
            {pet.breed ? ` · ${pet.breed}` : ''}
          </p>
        </div>

        <p className="pt-1 flex items-center gap-1.5 text-xs font-medium text-stone-500 truncate">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#F97316]" />
          <span className="truncate">{locationText}</span>
        </p>
      </div>
    </Link>
  );
}
