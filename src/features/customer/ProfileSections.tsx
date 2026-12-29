import { Heart, Star, X } from "lucide-react";
import type { Salon, Specialist } from "@/features/marketplace/data";
import { getPublicSalons } from "@/features/marketplace/publicCatalog";
import type { CustomerContextValue } from "./CustomerContext";
import EmptyState from "@/components/common/EmptyState";
import { useCustomerText } from "@/features/locale/customerText";
import LocalizedText from "@/features/locale/LocalizedText";

import CatalogButton from "./CatalogButton";
type FavoritesProps = {
  salons: Salon[];
  masters: Specialist[];
  onOpenSalon: (id: number) => void;
  onOpenMaster: (id: number) => void;
  onBook: CustomerContextValue["openBooking"];
  onRemoveSalon: (id: number) => void;
  onRemoveMaster: (id: number) => void;
};

export function ProfileFavorites({
  salons,
  masters,
  onOpenSalon,
  onOpenMaster,
  onBook,
  onRemoveSalon,
  onRemoveMaster,
}: FavoritesProps) {
  const ct = useCustomerText();
  return (
    <div className="space-y-3">
      {salons.map((salon) => (
        <article
          key={`s-${salon.id}`}
          className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 sm:flex min-w-0 rounded-2xl border border-slate-200 bg-white p-3"
        >
          <button
            type="button"
            onClick={() => onOpenSalon(salon.id)}
            className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
          >
            <img src={salon.image} alt="" className="size-12 shrink-0 rounded-xl object-cover" />
            <span className="min-w-0">
              <strong className="block truncate text-xs">{salon.name}</strong>
              <span className="block truncate text-[10px] text-slate-400">{salon.tag}</span>
              <span className="mt-0.5 flex items-center gap-1 text-[10px] font-bold text-amber-500">
                <Star size={11} fill="currentColor" /> {salon.rating} · {ct("ui.salon")}
              </span>
            </span>
          </button>
          <button
            type="button"
            hidden={salon.paused}
            onClick={() => onBook(salon)}
            className="col-span-2 row-start-2 min-h-11 cursor-pointer rounded-xl bg-brand-primary px-2.5 py-1.5 text-[11px] font-black"
          >
            {ct("ui.book3")}
          </button>
          <button
            type="button"
            onClick={() => onRemoveSalon(salon.id)}
            aria-label={`${salon.name} sil`}
            className="col-start-2 row-start-1 flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-slate-100 text-slate-500"
          >
            <X size={15} />
          </button>
        </article>
      ))}
      {masters.map((master) => {
        const salon = getPublicSalons().find((item) => item.id === master.salonId);
        return (
          <article
            key={`m-${master.id}`}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 sm:flex min-w-0 rounded-2xl border border-slate-200 bg-white p-3"
          >
            <button
              type="button"
              onClick={() => onOpenMaster(master.id)}
              className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
            >
              <img src={master.photo} alt="" className="size-12 shrink-0 rounded-xl object-cover" />
              <span className="min-w-0">
                <strong className="block truncate text-xs">{master.name}</strong>
                <span className="block truncate text-[10px] text-slate-400">
                  <LocalizedText value={master.title} />
                </span>
                <span className="mt-0.5 flex items-center gap-1 text-[10px] font-bold text-amber-500">
                  <Star size={11} fill="currentColor" /> {master.rating} · {ct("booking.staff")}
                </span>
              </span>
            </button>
            {salon && (
              <button
                type="button"
                hidden={salon.paused}
                onClick={() => onBook(salon, master)}
                className="col-span-2 row-start-2 min-h-11 cursor-pointer rounded-xl bg-brand-primary px-2.5 py-1.5 text-[11px] font-black"
              >
                {ct("ui.book3")}
              </button>
            )}
            <button
              type="button"
              onClick={() => onRemoveMaster(master.id)}
              aria-label={`${master.name} sil`}
              className="col-start-2 row-start-1 flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-slate-100 text-slate-500"
            >
              <X size={15} />
            </button>
          </article>
        );
      })}
      {salons.length + masters.length === 0 && (
        <EmptyState
          title={ct("ui.noFavoriteSalonsOrSpecialists")}
          description={ct("ui.tapTheHeartInTheCatalogTo")}
          action={<CatalogButton />}
          icon={Heart}
          compact
        />
      )}
    </div>
  );
}
