import NearbySlots from "./NearbySlots";
import { profileFor, type CatalogBusiness } from "@/features/marketplace/publicCatalog";
import { Navigate as RedirectToProfile } from "react-router";
import { Link, useNavigate, useParams } from "react-router";
import Breadcrumbs from "@/features/marketplace/components/Breadcrumbs";
import ServiceList from "@/features/marketplace/components/ServiceList";
import type { Service } from "@/features/marketplace/data";
import { useCustomer } from "@/features/customer/useCustomer";
import { getPublicSalons, useMarketplaceRevision } from "@/features/marketplace/publicCatalog";
import { getPublicBranches } from "@/features/marketplace/publicDetails";
import MasterHero from "./MasterHero";
import PhotoGallery from "@/features/marketplace/components/PhotoGallery";
import LocalReviews from "@/features/marketplace/components/LocalReviews";
import EmptyState from "@/components/common/EmptyState";
import { UserRoundSearch } from "lucide-react";
import { useCustomerText } from "@/features/locale/customerText";
import { useTranslations } from "@/features/locale/language";

export default function MasterPage({ direct, target }: { direct?: CatalogBusiness; target?: number }) {
  useMarketplaceRevision();
  const ct = useCustomerText();
  const { t } = useTranslations();
  const { id } = useParams();
  const numeric = target ?? Number(id);
  const canonical = direct ? undefined : profileFor(numeric, true);

  const all = getPublicSalons(direct ? [direct] : undefined);
  const navigate = useNavigate();
  const master = all.flatMap((s) => s.specialists ?? []).find((item) => item.id === numeric);
  const { favoriteMasterIds, toggleMasterFavorite, openBooking } = useCustomer();

  if (canonical) return <RedirectToProfile replace to={"/" + canonical + window.location.search} />;
  if (!master)
    return (
      <div className="container mx-auto px-4 py-8 sm:py-12">
        <EmptyState
          title={ct("ui.specialistNotFound")}
          description={ct("ui.theSpecialistYouRequestedDoesNotExist")}
          icon={UserRoundSearch}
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

  const salon = all.find((item) => item.id === master.salonId);
  const linkedSalon = salon?.isIndividual ? undefined : salon;
  const workplaceBranch = linkedSalon
    ? getPublicBranches(linkedSalon).find((branch) => branch.id === master.partnerBranchId)
    : undefined;
  const paused = salon?.paused || salon?.branches?.find((b) => b.id === master.partnerBranchId)?.paused;
  const book = (service?: Service) => {
    if (salon && !paused) openBooking(salon, master, service);
  };
  const portfolio = master.portfolio ?? [];

  return (
    <div className="container mx-auto space-y-4 px-4 py-5 pb-28 sm:space-y-6 sm:py-7">
      {paused && <p className="rounded-2xl bg-amber-50 p-4 text-sm">{ct("online.paused")}</p>}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold sm:hidden"
        >
          ← {ct("ui.back")}
        </button>
        <Breadcrumbs items={[{ label: t("catalog"), to: "/catalog" }, { label: master.name }]} />
      </div>
      <MasterHero
        master={master}
        salon={linkedSalon}
        location={workplaceBranch?.address || (salon?.isIndividual ? salon.location : undefined)}
        hasBooking={!!salon && !paused}

        isFavorite={favoriteMasterIds.includes(master.id)}
        onToggleFavorite={() => toggleMasterFavorite(master.id)}
        onBook={() => book()}
      />
      {salon && !paused && <NearbySlots key={master.id} salon={salon} master={master} />}
      <div className="grid min-w-0 grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-5">
          {(master.bio || !salon?.isIndividual) && (
            <section className="rounded-3xl border border-slate-200 bg-white p-5">
              <h2 className="text-lg font-bold">{ct("ui.aboutTheSpecialist")}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {master.bio || `${master.name} — ${ct("ui.aProfessionalSpecialistWhoTakesAnIndividual")}`}
              </p>
            </section>
          )}
          {linkedSalon && (
            <>
              <section className="rounded-3xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-bold">{ct("ui.workplace")}</h2>
                  <Link
                    to={direct?.slug ? "/" + direct.slug : `/salon/${linkedSalon.id}`}
                    className="text-xs font-semibold underline"
                  >
                    {ct("ui.viewVenue")}
                  </Link>
                </div>
                <Link
                  to={direct?.slug ? "/" + direct.slug : `/salon/${linkedSalon.id}`}
                  className="mt-4 flex min-w-0 items-center gap-3 rounded-2xl bg-slate-50 p-3"
                >
                  <img
                    src={workplaceBranch?.logo || linkedSalon.image}
                    alt=""
                    className="size-14 shrink-0 rounded-xl object-cover"
                  />
                  <span className="min-w-0">
                    <strong className="block break-words text-sm">{linkedSalon.name}</strong>
                    {workplaceBranch && (
                      <span className="block text-xs font-medium text-slate-600">{workplaceBranch.name}</span>
                    )}
                    <span className="text-xs text-slate-500">
                      {workplaceBranch?.address || linkedSalon.location}
                    </span>
                  </span>
                </Link>
              </section>
            </>
          )}
          {salon && (
            <ServiceList
              staffId={master.partnerStaffId}
              services={master.services ?? salon.services}
              onBook={paused ? undefined : book}
            />
          )}
          {portfolio.length > 0 && (
            <div>
              <PhotoGallery images={portfolio} title={ct("ui.portfolio")} />
            </div>
          )}
          <LocalReviews subject={`master-${master.id}`} title={ct("ui.reviews")} />
        </div>
        {linkedSalon && (
          <aside className="min-w-0 rounded-3xl border border-slate-200 bg-white p-5 lg:sticky lg:top-5">
            <p className="text-xs font-semibold text-slate-400">{ct("ui.onlineBooking2")}</p>
            <h2 className="mt-1 font-bold">{ct("ui.bookThisSpecialist")}</h2>
            <p className="mt-1 text-xs text-slate-500">{ct("ui.chooseATimeWithoutCalling")}</p>
            <button
              type="button"
              hidden={paused}
              disabled={paused}
              onClick={() => book()}
              className="mt-5 min-h-11 w-full rounded-xl bg-brand-primary px-4 text-sm font-bold"
            >
              {ct("ui.book4")}
            </button>
          </aside>
        )}
        {salon?.isIndividual && (
          <aside className="rounded-3xl border border-slate-200 bg-white p-5 lg:sticky lg:top-5">
            <p className="text-xs font-semibold text-slate-400">{ct("ui.onlineBooking2")}</p>
            <h2 className="mt-1 font-bold">{ct("ui.bookTheSpecialistDirectly")}</h2>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              {ct("ui.chooseAServiceAndAnAvailableTime")}
            </p>
            <button
              type="button"
              hidden={paused}
              disabled={paused}
              onClick={() => book()}
              className="mt-5 min-h-11 w-full rounded-xl bg-brand-primary px-4 text-sm font-bold"
            >
              {ct("ui.chooseTime")}
            </button>
          </aside>
        )}
      </div>
    </div>
  );
}
