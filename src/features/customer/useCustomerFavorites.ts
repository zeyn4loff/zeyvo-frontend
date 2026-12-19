import { useEffect, useState, useRef } from "react";
import type { Customer } from "./CustomerContext";
import { useCustomerText } from "@/features/locale/customerText";
import { showToast } from "@/components/common/toast";
import {
  getPublicSalons,
  getPublicSpecialists,
  isPublicCatalogSettled,
  useMarketplaceRevision,
} from "@/features/marketplace/publicCatalog";
import { fetchCustomerFavorites, setCustomerFavorite, type FavoriteTarget } from "./customerFavoritesApi";
export function useCustomerFavorites(user: Customer | null, requestLogin: () => void) {
  const ct = useCustomerText();
  const marketplaceRevision = useMarketplaceRevision();
  const [favoriteSalonIds, setFavoriteSalonIds] = useState<number[]>([]);
  const [favoriteMasterIds, setFavoriteMasterIds] = useState<number[]>([]);
  const [pendingFavorite, setPendingFavorite] = useState<{ type: "salons" | "masters"; id: number } | null>(
    null,
  );
  const favoriteSync = useRef(0);
  useEffect(() => {
    if (!user || !isPublicCatalogSettled()) return;
    const version = ++favoriteSync.current;
    void fetchCustomerFavorites()
      .then((favorites) => {
        if (version !== favoriteSync.current) return;
        const salons = getPublicSalons();
        const specialists = getPublicSpecialists();
        const salonIds = new Set(
          favorites.filter((item) => item.type === "business").map((item) => item.targetId),
        );
        const staffIds = new Set(
          favorites.filter((item) => item.type === "staff").map((item) => item.targetId),
        );
        const individualIds = new Set(
          favorites.filter((item) => item.type === "individual").map((item) => item.targetId),
        );
        setFavoriteSalonIds(
          salons
            .filter((salon) => salon.partner && salonIds.has(salon.partner.businessId))
            .map((salon) => salon.id),
        );
        setFavoriteMasterIds(
          specialists
            .filter((master) =>
              master.partnerStaffId
                ? staffIds.has(master.partnerStaffId)
                : individualIds.has(
                    salons.find((salon) => salon.id === master.salonId)?.partner?.businessId || "",
                  ),
            )
            .map((master) => master.id),
        );
      })
      .catch(() => {
        if (version === favoriteSync.current) showToast(ct("sync.failed"));
      });
    return () => {
      favoriteSync.current += 1;
    };
  }, [user, marketplaceRevision, ct]);
  function favoriteTarget(type: "salons" | "masters", id: number): FavoriteTarget | null {
    const salon = type === "salons" ? getPublicSalons().find((item) => item.id === id) : null;
    if (salon?.partner?.ownerId === "server") return { type: "business", targetId: salon.partner.businessId };
    if (type === "masters") {
      const master = getPublicSpecialists().find((item) => item.id === id);
      const business = getPublicSalons().find((item) => item.id === master?.salonId);
      if (business?.partner?.ownerId === "server")
        return master?.partnerStaffId
          ? { type: "staff", targetId: master.partnerStaffId }
          : { type: "individual", targetId: business.partner.businessId };
    }
    return null;
  }
  function toggleSalonFavorite(id: number) {
    if (!user) {
      setPendingFavorite({ type: "salons", id });
      requestLogin();
      return;
    }
    const target = favoriteTarget("salons", id);
    if (!target) return;
    const selected = !favoriteSalonIds.includes(id);
    setFavoriteSalonIds((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
    void setCustomerFavorite(target, selected).catch(() =>
      setFavoriteSalonIds((current) =>
        selected ? current.filter((value) => value !== id) : [...current, id],
      ),
    );
  }
  function toggleMasterFavorite(id: number) {
    if (!user) {
      setPendingFavorite({ type: "masters", id });
      requestLogin();
      return;
    }
    const target = favoriteTarget("masters", id);
    if (!target) return;
    const selected = !favoriteMasterIds.includes(id);
    setFavoriteMasterIds((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
    void setCustomerFavorite(target, selected).catch(() =>
      setFavoriteMasterIds((current) =>
        selected ? current.filter((value) => value !== id) : [...current, id],
      ),
    );
  }
  return {
    favoriteSalonIds,
    setFavoriteSalonIds,
    favoriteMasterIds,
    setFavoriteMasterIds,
    pendingFavorite,
    setPendingFavorite,
    favoriteTarget,
    toggleSalonFavorite,
    toggleMasterFavorite,
  };
}
