import { profileFor, type CatalogBusiness } from "@/features/marketplace/publicCatalog";
import { Navigate as RedirectToProfile } from "react-router";
import { Link, Navigate, useNavigate, useParams } from "react-router";
import Breadcrumbs from "@/features/marketplace/components/Breadcrumbs";
import ServiceList from "@/features/marketplace/components/ServiceList";
import { getPublicSalons, useMarketplaceRevision } from "@/features/marketplace/publicCatalog";
import { useCustomer } from "@/features/customer/useCustomer";
import SalonHero from "./SalonHero";
import SalonSpecialists from "./SalonSpecialists";
import SalonDetails from "./SalonDetails";
import PhotoGallery from "@/features/marketplace/components/PhotoGallery";
import LocalReviews from "@/features/marketplace/components/LocalReviews";
import { getPublicBranches } from "@/features/marketplace/publicDetails";
import { useState } from "react";
import EmptyState from "@/components/common/EmptyState";
import { Store } from "lucide-react";
import { useCustomerText } from "@/features/locale/customerText";
import { useTranslations } from "@/features/locale/language";

export default function SalonPage({
  direct,
  target,
  initialBranch,
}: {
  direct?: CatalogBusiness;
  target?: number;
  initialBranch?: string;
}) {
  const ct = useCustomerText();
  const { t } = useTranslations();
  const { id } = useParams();
  const numeric = target ?? Number(id);
  const canonical = direct ? undefined : profileFor(numeric, false);

  const all = getPublicSalons(direct ? [direct] : undefined);
  const navigate = useNavigate();
  useMarketplaceRevision();
  const salon = all.find((item) => item.id === numeric);
  const [branchId, setBranchId] = useState<string | null>(initialBranch ?? null);
  const { favoriteSalonIds, toggleSalonFavorite, openBooking } = useCustomer();

  if (canonical) return <RedirectToProfile replace to={"/" + canonical + window.location.search} />;
  if (!salon)
    return (
      <div className="container mx-auto px-4 py-8 sm:py-12">
        <EmptyState
          title={ct("ui.venueNotFound")}
          description={ct("ui.theVenueYouRequestedDoesNotExist")}
          icon={Store}
          action={
            <Link
              to="/catalog"
              className="inline-flex min-h-11 items-center rounded-xl bg-brand-primary px-5 text-sm font-bold text-slate-900"
            >
              {ct("ui.backToCatalog")}
            </Link>
          }
        />
      </div>
    );
  if (salon.isIndividual)
    return <Navigate to={`/master/${salon.specialists?.[0]?.id ?? ""}${window.location.search}`} replace />;

  const branches = getPublicBranches(salon);
  const selectedBranch = branches.find((branch) => branch.id === branchId) || branches[0];
  const paused = salon.paused || selectedBranch?.paused;
  const specialists = all
    .flatMap((s) => s.specialists ?? [])
    .filter(
      (item) =>
        item.salonId === salon.id && (!item.partnerBranchId || item.partnerBranchId === selectedBranch.id),
    );
  const photos = selectedBranch.photos?.filter((src) => src?.trim()) ?? [];
  const interior = salon.branches?.length
    ? photos.map((src, index) => ({
        src,
        label: `${selectedBranch.name} · ${ct("ui.interior")} ${index + 1}`,
        type: "interior" as const,
      }))
    : (salon.gallery ?? []).filter((image) => image.src?.trim());
  const gallery = [...interior, ...specialists.flatMap((member) => member.portfolio ?? [])];
  const book = (service?: (typeof salon.services)[number]) =>
    !paused && openBooking(salon, undefined, service, undefined, selectedBranch);

  const sections = [
    ["services", "ui.services"],
    ...(specialists.length ? [["staff", "ui.specialists3"]] : []),
    ["about", "ui.about"],
    ...(interior.length ? [["photos", "ui.photoGallery"]] : []),
    ["reviews", "ui.reviews"],
  ];
  return (
    <div className="container mx-auto space-y-4 px-4 py-5 pb-40 sm:space-y-6 sm:py-7">
      {paused && <p className="rounded-2xl bg-amber-50 p-4 text-sm">{ct("online.paused")}</p>}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold sm:hidden"
        >
          ← {ct("ui.back")}
        </button>
        <Breadcrumbs items={[{ label: t("catalog"), to: "/catalog" }, { label: salon.name }]} />
      </div>
      <SalonHero
        salon={salon}
        branchName={selectedBranch.name}
        location={selectedBranch.address}
        hours={selectedBranch.hours}
        phone={selectedBranch.phone}
        scheduleDays={selectedBranch.scheduleDays}
        image={selectedBranch.logo}
        whatsapp={selectedBranch.whatsapp}
        instagram={selectedBranch.instagram}
        facebook={selectedBranch.facebook}
        isFavorite={favoriteSalonIds.includes(salon.id)}
        onToggleFavorite={() => toggleSalonFavorite(salon.id)}
        paused={paused}
        onBook={() => book()}
      />
      <nav aria-label={salon.name} className="flex flex-wrap gap-1 rounded-2xl bg-slate-200/70 p-1">
        {sections.map(([key, label]) => (
          <button
            type="button"
            key={key}
            className="min-h-10 flex-auto rounded-xl px-3 text-xs font-bold text-slate-700 transition-colors hover:bg-white focus:bg-white focus:shadow-sm"
            onClick={() =>
              document.getElementById("salon-" + key)?.scrollIntoView({
                behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
                  ? "instant"
                  : "smooth",
              })
            }
          >
            {ct(label)}
          </button>
        ))}
      </nav>
      <div className="scroll-mt-3" id="salon-services">
        <ServiceList services={salon.services} onBook={paused ? undefined : book} />
      </div>
      {specialists.length > 0 && (
        <div className="scroll-mt-3" id="salon-staff">
          <SalonSpecialists specialists={specialists} />
        </div>
      )}
      <div className="scroll-mt-3" id="salon-about">
        <SalonDetails
          salon={salon}
          branches={branches}
          selectedBranch={selectedBranch}
          onSelectBranch={setBranchId}
        />
      </div>
      {interior.length > 0 && (
        <div className="scroll-mt-3" id="salon-photos">
          <PhotoGallery key={selectedBranch.id} images={gallery} title={ct("ui.photoGallery")} />
        </div>
      )}
      <div className="scroll-mt-3" id="salon-reviews">
        <LocalReviews subject={`salon-${salon.id}`} title={ct("ui.customerReviews")} />
      </div>
      {!paused && salon.services.length > 0 && (
        <div className="fixed inset-x-0 bottom-[calc(3.5rem+1px+env(safe-area-inset-bottom))] z-40 flex items-center justify-between border-t border-slate-200 bg-white/95 px-4 py-3 shadow-2xl backdrop-blur-md gap-2 md:hidden">
          <div>
            <p className="text-[10px] font-bold text-slate-400">{ct("ui.startingPrice2")}</p>
            <strong className="text-base">
              {Math.min(...salon.services.map((service) => service.price))} ₼
            </strong>
          </div>
          <button
            type="button"

            onClick={() => book()}
            className="min-h-11 flex-1 rounded-xl bg-brand-primary px-3 text-xs font-black"
          >
            {ct("ui.bookOnline")}
          </button>
        </div>
      )}
    </div>
  );
}
