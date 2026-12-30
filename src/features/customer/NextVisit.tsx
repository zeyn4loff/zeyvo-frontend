import { useEffect, useState } from "react";
import { CalendarDays, ChevronRight } from "lucide-react";
import { useCustomer } from "./useCustomer";
import { useCustomerText } from "../locale/customerText";
import { groupVisit, visitTime } from "./visits";
export default function NextVisit({ onOpen }: { onOpen?: () => void }) {
  const { user, bookings, openModal } = useCustomer(),
    ct = useCustomerText();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!user) return;
    const timer = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(timer);
  }, [user]);
  const next = bookings
    .filter((b) => groupVisit(b, now) === "upcoming")
    .sort((a, b) => visitTime(a) - visitTime(b))[0];
  const offer = bookings.find((b) => b.correction?.state === "available" && b.correction.online);
  if (!user) return null;
  if (!next && offer)
    return (
      <button
        type="button"
        className="mb-3 flex min-h-14 w-full flex-wrap items-center gap-2 rounded-2xl bg-lime-50 p-3 text-left text-sm font-bold"
        onClick={() => openModal("bookings")}
      >
        <CalendarDays size={18} />
        {ct("corr.title")} · {offer.service} · {ct("corr.choose")} <ChevronRight size={16} />
      </button>
    );
  if (!next) return null;
  return (
    <button
      className="mb-3 flex min-h-16 w-full items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 text-left shadow-sm hover:border-lime-400"
      type="button"
      onClick={() => (onOpen ? onOpen() : openModal("bookings"))}
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-primary">
        <CalendarDays size={20} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-semibold text-slate-500">
          {ct("clientNav.next")} · {ct(next.status ?? "Gözlənilir")}
        </span>
        <strong className="block text-sm">
          {next.date.split("-").reverse().join(".")} · {next.time}
        </strong>
        <span className="block truncate text-xs">
          {next.salonName} · {next.service}
        </span>
      </span>
      <ChevronRight size={16} />
    </button>
  );
}
