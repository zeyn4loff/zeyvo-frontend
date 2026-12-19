import { Check, Clock3, MapPin } from "lucide-react";
import type { Salon, SalonBranch } from "@/features/marketplace/data";
import { branchAmenityOptions } from "@/features/marketplace/amenities";
import { useAmenities } from "@/features/marketplace/useAmenities";
import { useCustomerText } from "@/features/locale/customerText";
import LocalizedText from "@/features/locale/LocalizedText";

export default function SalonDetails({
  salon,
  branches,
  selectedBranch,
  onSelectBranch,
}: {
  salon: Salon;
  branches: SalonBranch[];
  selectedBranch: SalonBranch;
  onSelectBranch: (id: string) => void;
}) {
  const ct = useCustomerText();
  const { options: amenityOptions } = useAmenities(true);
  const address = selectedBranch.address || salon.location;
  const hours = selectedBranch.hours || salon.workHours || "09:00 – 21:00";
  const amenities = selectedBranch.amenities ?? (salon.partner ? [] : branchAmenityOptions);
  const mapUrl =
    selectedBranch.mapUrl ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${selectedBranch.city || salon.city || "Bakı"} ${address}`)}`;
  return (
    <div className="space-y-4 sm:space-y-5">
      {branches.length > 1 && (
        <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-black">{ct("ui.chooseABranch")}</h2>
              <p className="mt-1 text-xs text-slate-500">
                <LocalizedText value={"ui.theAddressOpeningHoursAndReservationAre"} />
              </p>
            </div>
            <span className="shrink-0 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-black">
              {branches.length} <LocalizedText value={"ui.branch4"} />
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {branches.map((branch) => {
              const active = selectedBranch.id === branch.id;
              return (
                <button
                  key={branch.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectBranch(branch.id)}
                  className={`relative min-h-26 overflow-hidden rounded-2xl border p-3.5 text-left transition ${active ? "border-slate-900 bg-slate-900 text-white shadow-md" : "border-slate-200 bg-white hover:bg-slate-50"}`}
                >
                  {active && <span className="absolute inset-x-0 top-0 h-1 bg-brand-primary" />}
                  <span className="flex items-start justify-between gap-3">
                    <strong className="text-xs sm:text-sm">{branch.name}</strong>
                    <span
                      className={`flex size-6 shrink-0 items-center justify-center rounded-full ${active ? "bg-brand-primary text-slate-900" : "border border-slate-200 bg-slate-50 text-transparent"}`}
                    >
                      <Check size={14} />
                    </span>
                  </span>
                  <span
                    className={`mt-2 flex items-start gap-1.5 text-xs ${active ? "text-white/70" : "text-slate-500"}`}
                  >
                    <MapPin size={13} className="shrink-0" />
                    {branch.address}
                  </span>
                  <span className="mt-1.5 flex items-center gap-1.5 text-xs font-bold">
                    <Clock3 size={13} />
                    {branch.hours || hours}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}
      <section className="grid min-w-0 gap-4 md:grid-cols-12 sm:gap-5">
        <div className="flex min-w-0 flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-sm md:col-span-7 sm:p-6">
          <div>
            <h2 className="mb-2 text-sm font-black sm:text-base">{ct("ui.about")}</h2>
            <p className="text-sm font-medium leading-relaxed text-slate-600 sm:text-sm">
              {selectedBranch.description || salon.description || `${salon.name} — ${salon.tag}.`}
              {!salon.partner &&
                " Yüksək sanitariya standartları, sertifikatlı avadanlıqlar və peşəkar komanda."}
            </p>
          </div>
          {amenities.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5 border-t border-slate-200 pt-3 text-xs font-semibold text-slate-600">
              {amenities.map((item) => (
                <span key={item} className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1">
                  <Check size={12} className="text-emerald-600" />
                  {amenityOptions.find((option) => option.code === item)?.name ?? item}
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="min-w-0 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm md:col-span-5 sm:p-6">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="text-sm font-black sm:text-base">{ct("ui.onTheMap")}</h2>
            <span className="text-xs text-slate-400">{ct("ui.selectedBranch")}</span>
          </div>
          <div className="relative flex h-28 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 sm:h-32">
            <div
              className="absolute inset-0 opacity-40"
              style={{
                backgroundImage: "radial-gradient(#94a3b8 1px, transparent 1px)",
                backgroundSize: "16px 16px",
              }}
            />
            <div className="relative z-10 flex flex-col items-center">
              <div className="flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-extrabold text-white shadow-md">
                <span className="size-1.5 rounded-full bg-brand-primary" />
                {selectedBranch.name}
              </div>
              <div className="-mt-1 size-2 rotate-45 bg-slate-900" />
            </div>
            <a
              href={mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="absolute bottom-2 right-2 rounded-lg bg-white/95 px-2.5 py-1 text-xs font-black shadow-sm"
            >
              {ct("ui.openMap")}
            </a>
          </div>
          <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
            <h3 className="flex items-center gap-2 border-b border-slate-200 pb-1.5 text-xs font-black">
              <Clock3 size={16} />
              {ct("ui.openingHours")}
            </h3>
            {selectedBranch.scheduleDays ? (
              (["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const).map((key, index) => {
                const day = selectedBranch.scheduleDays?.[key];
                return (
                  <div
                    key={key}
                    className="flex items-center justify-between gap-3 border-b border-slate-200 py-2 text-xs last:border-0"
                  >
                    <span className="font-semibold text-slate-500">
                      {
                        [
                          "Bazar ertəsi",
                          "Çərşənbə axşamı",
                          "Çərşənbə",
                          "Cümə axşamı",
                          "Cümə",
                          "Şənbə",
                          "Bazar",
                        ][index]
                      }
                    </span>
                    <strong className={day?.isOff ? "text-rose-600" : "whitespace-nowrap"}>
                      {day?.isOff ? ct("ui.closed2") : day ? `${day.open} – ${day.close}` : hours}
                    </strong>
                  </div>
                );
              })
            ) : (
              <>
                <div className="flex items-center justify-between gap-3 border-b border-slate-200 py-2 text-xs">
                  <span className="font-semibold text-slate-500">
                    <LocalizedText value={"ui.mondaySaturday"} />
                  </span>
                  <strong className="whitespace-nowrap">{hours}</strong>
                </div>
                <div className="flex items-center justify-between gap-3 py-2 text-xs">
                  <span className="font-semibold text-slate-500">
                    <LocalizedText value={"ui.sunday"} />
                  </span>
                  <strong className="text-rose-600">{ct("ui.closed2")}</strong>
                </div>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
