import { useState, useEffect } from "react";
import type { Salon, Specialist } from "@/features/marketplace/data";
import { bookingDates, offersService } from "@/features/customer/bookingOptions";
import { useCustomer } from "@/features/customer/useCustomer";
import { fetchAvailableSlots } from "@/features/customer/onlineBookingApi";
import { useCustomerText } from "@/features/locale/customerText";
export default function NearbySlots({ salon, master }: { salon: Salon; master: Specialist }) {
  const { openBooking, modal } = useCustomer(),
    ct = useCustomerText();
  const services = (master.services ?? salon.services).filter(
    (s) => s.partnerServiceId && offersService(master, s),
  );
  const [selected, setSelected] = useState("");
  const service = services.find((s) => s.partnerServiceId === selected) ?? services[0];
  const branch = master.partnerBranchId
    ? salon.branches?.find((b) => b.id === master.partnerBranchId)
    : salon.branches?.[0];
  const company = salon.partner?.businessId,
    staff = master.partnerStaffId,
    eligible = !!staff || salon.isIndividual,
    id = service?.partnerServiceId,
    branchId = branch?.id,
    zone = branch?.timeZone,
    days = service?.maxAdvanceDays;
  const [result, setResult] = useState<{ id: string; date: string; times: string[]; failed?: boolean }>();
  useEffect(() => {
    if (!company || !branchId || !eligible || !id || modal) return;
    let active = true;
    async function load(business: string, location: string, person: string | undefined, serviceId: string) {
      try {
        for (const day of bookingDates(Date.now(), zone, Math.min(2, days ?? 30))) {
          const slots = await fetchAvailableSlots(business, location, serviceId, day.value, person);
          if (!active) return;
          const times = slots
            .filter((s) => !person || s.staffId === person)
            .map((s) => s.time)
            .sort()
            .slice(0, 4);
          if (times.length) {
            setResult({ id: serviceId, date: day.value, times });
            return;
          }
        }
        setResult({ id: serviceId, date: "", times: [] });
      } catch {
        if (active) setResult({ id: serviceId, date: "", times: [], failed: true });
      }
    }
    void load(company, branchId, staff, id);
    return () => {
      active = false;
    };
  }, [eligible, company, branchId, staff, id, zone, days, modal]);
  if (!branch || !company || !eligible || !id) return null;
  return (
    <section className="space-y-3 rounded-3xl border border-slate-200 bg-white p-4">
      <h2 className="text-sm font-bold">{ct("clientNav.slots")}</h2>
      <select
        aria-label={ct("booking.service")}
        className="min-h-11 w-full min-w-0 rounded-xl bg-slate-100 px-2 text-sm"
        value={id}
        onChange={(e) => {
          setSelected(e.target.value);
          setResult(undefined);
        }}
      >
        {services.map((s) => (
          <option key={s.id} value={s.partnerServiceId}>
            {s.name} · {s.price} ₼
          </option>
        ))}
      </select>
      <div role="status" className="flex flex-wrap items-center gap-2 text-sm">
        {result?.id !== id ? (
          "…"
        ) : result.failed ? (
          ct("sync.failed")
        ) : result.times.length ? (
          <>
            <strong>{result.date.split("-").reverse().join(".")}</strong>
            {result.times.map((t) => (
              <button
                className="min-h-11 rounded-xl bg-brand-primary px-3 font-bold"
                type="button"
                key={t}
                onClick={() => openBooking(salon, master, service, t, branch, result.date)}
              >
                {t}
              </button>
            ))}
          </>
        ) : (
          ct("clientNav.later")
        )}
      </div>
      <button
        type="button"
        className="min-h-11 text-sm font-bold underline"
        onClick={() => openBooking(salon, master, service, undefined, branch)}
      >
        {ct("clientNav.other")}
      </button>
    </section>
  );
}
