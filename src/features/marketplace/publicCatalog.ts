import { categories, type Salon, type Service, type Specialist } from "./data";
import { useEffect, useSyncExternalStore } from "react";

let marketplaceRevision = 0;
export interface CatalogBusiness {
  slug?: string;
  paused?: boolean;
  id: string;
  type: "business" | "individual";
  name: string;
  description: string;
  rating: number;
  reviewsCount: number;
  branches: {
    paused?: boolean;
    timeZone?: string;
    id: string;
    name: string;
    city: string;
    address: string;
    description: string;
    category: string;
    amenities: string[];
    scheduleDays: Record<string, { isOff: boolean; open: string; close: string }>;
    hours: string;
    phone: string;
    logo: string;
    photos: string[];
    whatsapp: string;
    instagram: string;
    facebook: string;
  }[];
  services: {
    maxAdvanceDays?: number;
    corrections?: Pick<
      import("../business/services/services").CorrectionRule,
      "staffId" | "enabled" | "price" | "duration" | "start" | "end" | "online"
    >[];
    id: string;
    name: string;
    category: string;
    price: number;
    duration: number;
    staffIds: string[];
    workPhotos?: { url: string; staffId: string }[];
  }[];
  staff: {
    slug?: string;
    id: string;
    branchId: string | null;
    name: string;
    specialization: string;
    bio: string;
    avatar: string;
    rating: number;
    reviewsCount: number;
  }[];
}
let serverBusinesses: CatalogBusiness[] = [];
let catalogSettled = false;
let catalogRequested = false;
let catalogError = false;
async function loadPublicCatalog(): Promise<void> {
  try {
    const [response, taxonomyResponse] = await Promise.all([
      fetch("/api/v1/catalog?limit=48", { headers: { Accept: "application/json" } }),
      fetch("/api/v1/service-taxonomies", { headers: { Accept: "application/json" } }),
    ]);
    const [payload, taxonomyPayload] = await Promise.all([response.json(), taxonomyResponse.json()]);
    if (
      response.ok &&
      taxonomyResponse.ok &&
      payload.success &&
      taxonomyPayload.success &&
      Array.isArray(payload.data?.businesses) &&
      Array.isArray(taxonomyPayload.data?.categories) &&
      taxonomyPayload.data.categories.length > 0
    ) {
      const rows: CatalogBusiness[] = payload.data.businesses;
      let after = payload.data.next;
      while (after) {
        const response = await fetch("/api/v1/catalog?limit=48&after=" + encodeURIComponent(after), {
          headers: { Accept: "application/json" },
        });
        const page = await response.json();
        if (
          !response.ok ||
          !page.success ||
          !Array.isArray(page.data?.businesses) ||
          page.data.next === after
        )
          throw new Error("Catalog response is invalid");
        rows.push(...page.data.businesses);
        after = page.data.next;
      }
      serverBusinesses = rows.sort((a, b) => a.name.localeCompare(b.name, "az"));
      categories.splice(
        0,
        categories.length,
        ...taxonomyPayload.data.categories.map(
          (category: {
            id: string;
            name: string;
            azName: string;
            subcategories: { id: string; name: string; azName: string }[];
          }) => ({
            id: category.id,
            title: category.name,
            azName: category.azName,
            subcategories: category.subcategories.map((subcategory) => ({ ...subcategory, image: "" })),
          }),
        ),
      );
      catalogError = false;
    } else throw new Error("Catalog response is invalid");
  } catch {
    serverBusinesses = [];
    catalogError = true;
  } finally {
    catalogSettled = true;
    notifyMarketplace();
  }
}
export function isPublicCatalogSettled(): boolean {
  return catalogSettled;
}
export function hasPublicCatalogError(): boolean {
  return catalogError;
}
export async function refreshPublicCatalog(): Promise<void> {
  await loadPublicCatalog();
}
const listeners = new Set<() => void>();
function notifyMarketplace() {
  marketplaceRevision += 1;
  listeners.forEach((listener) => listener());
}
export function useMarketplaceRevision(): number {
  useEffect(() => {
    if (!catalogRequested) {
      catalogRequested = true;
      void loadPublicCatalog();
    }
  }, []);
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => marketplaceRevision,
    () => 0,
  );
}

import { stableId } from "./stableId";

function personalAvatar(name: string): string {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toLocaleUpperCase("az") ?? "")
    .join("")
    .replace(/[^\p{L}]/gu, "");
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><rect width="160" height="160" rx="32" fill="#d0f482"/><text x="80" y="102" text-anchor="middle" font-family="Arial,sans-serif" font-size="58" font-weight="700" fill="#111827">${initials}</text></svg>`)}`;
}

export function getPublicSalons(input: CatalogBusiness[] = serverBusinesses): Salon[] {
  const remote: Salon[] = input.map((business) => {
    const branch = business.branches[0];
    const category = branch?.category?.split("/")[0] || "beauty";
    const id = stableId(`server:${business.id}`);
    const services: Service[] = business.services.map((service) => ({
      id: stableId(`server:${service.id}`),
      partnerServiceId: service.id,
      maxAdvanceDays: service.maxAdvanceDays,
      corrections: service.corrections,
      staffIds: service.staffIds,
      name: service.name,
      category: service.category,
      price: service.price,
      duration: `${service.duration} dəq`,
    }));
    const publicStaff: Specialist[] = business.staff.map((member) => ({
      id: stableId(`server:${member.id}`),
      profileSlug: member.slug,
      partnerStaffId: member.id,
      partnerBranchId: member.branchId ?? branch?.id,
      topCategory: category,
      name: member.name,
      title: member.specialization || "Usta",
      salonName: business.name,
      salonId: id,
      rating: member.rating,
      photo: member.avatar || personalAvatar(member.name),
      bio: member.bio,
      portfolio: business.services.flatMap((service) =>
        (service.workPhotos ?? [])
          .filter((photo) => photo.staffId === member.id)
          .map((photo) => ({
            src: photo.url,
            label: `${member.name} · ${service.name}`,
            type: "works" as const,
          })),
      ),
      services: business.services
        .filter((service) => !service.staffIds.length || service.staffIds.includes(member.id))
        .map((service) => services.find((item) => item.partnerServiceId === service.id)!)
        .filter(Boolean),
    }));
    const specialists =
      business.type === "individual"
        ? [
            {
              id: stableId(`server:${business.id}:individual`),
              topCategory: category,
              name: business.name,
              title: "Fərdi usta",
              salonName: "",
              salonId: id,
              rating: business.rating,
              photo: branch?.logo || personalAvatar(business.name),
              bio: business.description,
              services,
              portfolio: publicStaff.flatMap((member) => member.portfolio ?? []),
            },
          ]
        : publicStaff;
    return {
      id,
      paused: business.paused,
      profileSlug: business.slug,
      isIndividual: business.type === "individual",
      partner: { ownerId: "server", businessId: business.id },
      city: branch?.city || "",
      topCategory: category,
      category: branch?.category?.split("/").at(-1) || "",
      name: business.name,
      tag: categories.find((item) => item.id === category)?.azName || category,
      rating: business.rating,
      reviewsCount: business.reviewsCount,
      location: branch?.address || branch?.city || "",
      workHours: branch?.hours,
      description: business.description || branch?.description || "",
      image: branch?.logo || branch?.photos[0] || "",
      services,
      slots: [],
      specialists,
      branches: business.branches.map((item) => ({
        paused: item.paused,
        id: item.id,
        name: item.name,
        address: item.address,
        city: item.city,
        hours: item.hours,
        phone: item.phone,
        amenities: item.amenities,
        description: item.description,
        logo: item.logo,
        photos: item.photos,
        timeZone: item.timeZone,
        scheduleDays: item.scheduleDays,
        whatsapp: item.whatsapp,
        instagram: item.instagram,
        facebook: item.facebook,
      })),
      contact: { phone: branch?.phone, instagram: branch?.instagram },
    };
  });
  return remote;
}

export function getCatalogSalons(): Salon[] {
  return getPublicSalons().filter((salon) => !salon.isIndividual);
}

export function getPublicSpecialists(): Specialist[] {
  return getPublicSalons().flatMap((salon) => salon.specialists ?? []);
}

export function profileFor(id: number, master: boolean) {
  for (const b of serverBusinesses) {
    if (!master && stableId("server:" + b.id) === id) return b.slug;
    if (master) {
      if (b.type === "individual" && stableId("server:" + b.id + ":individual") === id) return b.slug;
      const staff = b.staff.find((m) => stableId("server:" + m.id) === id);
      if (staff) return staff.slug;
    }
  }
}
