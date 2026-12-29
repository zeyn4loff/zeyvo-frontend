import { useNavigate } from "react-router";
import { ProfileFavorites } from "./ProfileSections";
import { useState } from "react";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useCustomer } from "./useCustomer";
import { useCustomerText } from "@/features/locale/customerText";
import { getPublicSalons, getPublicSpecialists } from "@/features/marketplace/publicCatalog";

export default function FavoritesModal() {
  const navigate = useNavigate();
  function go(url: string) {
    closeModal();
    navigate(url);
  }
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
              className={`min-w-0 min-h-11 [overflow-wrap:anywhere] flex-1 rounded-lg py-2 text-xs font-semibold ${filter === value ? "bg-white shadow-sm" : ""}`}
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
          <ProfileFavorites
            salons={filter === "masters" ? [] : favoriteSalons}
            masters={filter === "salons" ? [] : favoriteMasters}
            onOpenSalon={(id) => go("/salon/" + id)}
            onOpenMaster={(id) => go("/master/" + id)}
            onBook={openBooking}
            onRemoveSalon={toggleSalonFavorite}
            onRemoveMaster={toggleMasterFavorite}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
