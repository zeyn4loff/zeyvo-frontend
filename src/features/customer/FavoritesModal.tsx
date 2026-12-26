import { useState } from "react";
import { Heart } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useCustomer } from "./useCustomer";
import { useCustomerText } from "@/features/locale/customerText";
import { getPublicSalons, getPublicSpecialists } from "@/features/marketplace/publicCatalog";
import LocalizedText from "@/features/locale/LocalizedText";

export default function FavoritesModal() {
  const ct = useCustomerText();
  const {
    modal,
    closeModal,
    favoriteSalonIds,
    favoriteMasterIds,
    toggleSalonFavorite,
    toggleMasterFavorite,
    openBooking,
  } = useCustomer();
  const [filter, setFilter] = useState<"all" | "salons" | "masters">("all");
  const favoriteSalons = getPublicSalons().filter((item) => favoriteSalonIds.includes(item.id));
  const favoriteMasters = getPublicSpecialists().filter((item) => favoriteMasterIds.includes(item.id));
  return (
    <Dialog
      open={modal === "favorites"}
      onOpenChange={(open) => {
        if (!open) closeModal();
      }}
    >
      <DialogContent className="customer-drawer" overlayClassName="customer-overlay">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">{ct("ui.favorites")}</DialogTitle>
          <p className="text-xs text-slate-500">{ct("ui.placesAndSpecialistsYouLiked")}</p>
        </DialogHeader>
        <div className="flex rounded-xl bg-slate-100 p-1">
          {(["all", "salons", "masters"] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold ${filter === value ? "bg-white shadow-sm" : ""}`}
            >
              {value === "all" ? ct("ui.all") : value === "salons" ? ct("ui.places") : ct("ui.specialists2")}{" "}
              (
              {value === "all"
                ? favoriteSalons.length + favoriteMasters.length
                : value === "salons"
                  ? favoriteSalons.length
                  : favoriteMasters.length}
              )
            </button>
          ))}
        </div>
        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto">
          {(filter === "all" || filter === "salons") &&
            favoriteSalons.map((item) => (
              <div key={`s${item.id}`} className="flex items-center gap-3 rounded-xl border p-2">
                <img src={item.image} alt="" className="size-12 rounded-lg object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{item.name}</p>
                  <p className="text-xs text-slate-500">{item.tag}</p>
                </div>
                <button
                  type="button"
                  hidden={item.paused}
                  onClick={() => openBooking(item)}
                  className="text-xs font-semibold underline"
                >
                  {ct("ui.book3")}
                </button>
                <button
                  type="button"
                  aria-label={`${item.name} sil`}
                  onClick={() => toggleSalonFavorite(item.id)}
                  className="text-rose-500"
                >
                  <Heart size={17} fill="currentColor" />
                </button>
              </div>
            ))}
          {(filter === "all" || filter === "masters") &&
            favoriteMasters.map((item) => (
              <div key={`m${item.id}`} className="flex items-center gap-3 rounded-xl border p-2">
                <img src={item.photo} alt="" className="size-12 rounded-lg object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{item.name}</p>
                  <p className="text-xs text-slate-500">
                    <LocalizedText value={item.title} />
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={`${item.name} sil`}
                  onClick={() => toggleMasterFavorite(item.id)}
                  className="text-rose-500"
                >
                  <Heart size={17} fill="currentColor" />
                </button>
              </div>
            ))}
          {((filter === "salons" && !favoriteSalons.length) ||
            (filter === "masters" && !favoriteMasters.length) ||
            (filter === "all" && !favoriteSalons.length && !favoriteMasters.length)) && (
            <p className="py-10 text-center text-sm text-slate-500">{ct("ui.yourFavoritesListIsEmpty")}</p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
