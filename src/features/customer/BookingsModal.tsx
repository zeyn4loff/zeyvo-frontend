import EmptyState from "../../components/common/EmptyState";
import { useEffect, useState } from "react";
import { ChevronDown, CalendarDays, Clock3, MapPin, Scissors, UserRound, Bell } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useCustomer } from "./useCustomer";
import { useCustomerText } from "@/features/locale/customerText";

import type { Booking } from "./CustomerContext";
import CatalogButton from "./CatalogButton";
import { groupVisit, visitTime } from "./visits";
import VisitActions from "./VisitActions";

const statusStyle: Record<NonNullable<Booking["status"]>, string> = {
  Gözlənilir: "bg-lime-50 text-lime-800 ring-lime-200",
  Təsdiqləndi: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  Tamamlandı: "bg-slate-100 text-slate-700 ring-slate-200",
  "Ləğv edildi": "bg-rose-50 text-rose-700 ring-rose-200",
};

function BookingCard({ booking, now }: { booking: Booking; now: number }) {
  const ct = useCustomerText();
  const status = booking.status ?? "Gözlənilir";
  const date = booking.date ? booking.date.split("-").reverse().join(".") : ct("ui.dateNotSelected");
  const expired = groupVisit(booking, now) === "history" && status !== "Tamamlandı";
  return (
    <article className="[overflow-wrap:anywhere] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="h-1 bg-brand-primary" />
      <div className="space-y-4 p-4 sm:p-5">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-lime-50 text-lime-700">
            <CalendarDays size={21} />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="break-words text-sm font-bold text-slate-900 sm:text-base">{booking.salonName}</h3>
            {booking.branchName && (
              <p className="mt-0.5 flex items-start gap-1 break-words text-xs text-slate-500">
                <MapPin size={13} className="mt-0.5 shrink-0" />
                {booking.branchName}
              </p>
            )}
          </div>
          <span
            className={`max-w-[43%] break-words rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ${statusStyle[status]}`}
          >
            {expired ? ct("visits.past") : ct(status)}
          </span>
        </div>
        <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
          <p className="flex items-start gap-2 font-semibold">
            <Scissors size={15} className="mt-0.5 shrink-0 text-lime-700" />
            <span className="break-words">{booking.service}</span>
          </p>
          {booking.masterName && (
            <p className="mt-2 flex items-center gap-2 text-slate-500">
              <UserRound size={15} className="shrink-0" />
              {booking.masterName}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700">
            <CalendarDays size={14} className="text-lime-700" />
            {date}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700">
            <Clock3 size={14} className="text-lime-700" />
            {booking.time || "—"}
          </span>
        </div>
        <VisitActions now={now} booking={booking} group={groupVisit(booking, now)} />
      </div>
    </article>
  );
}

const groups = ["upcoming", "history", "cancelled", "corrections"] as const;
export function VisitList({
  notices = false,
  seen = {},
  onRead,
}: {
  notices?: boolean;
  seen?: Record<string, string>;
  onRead?: (id: string, version: string) => void;
}) {
  const [expanded, setExpanded] = useState("");
  const ct = useCustomerText(),
    { bookings } = useCustomer();
  const [tab, setTab] = useState<(typeof groups)[number]>(() =>
    new URLSearchParams(location.search).has("corrections") ||
    (!notices &&
      bookings.some((b) => b.correction?.state === "available") &&
      !bookings.some((b) => groupVisit(b, Date.now()) === "upcoming"))
      ? "corrections"
      : "upcoming",
  );
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);
  const items = notices
    ? [...bookings].sort(
        (a, b) => Date.parse(b.updatedAt || b.createdAt) - Date.parse(a.updatedAt || a.createdAt),
      )
    : bookings
        .filter((b) =>
          tab === "corrections"
            ? b.correctionOf || b.correction?.state === "available"
            : groupVisit(b, now) === tab,
        )
        .sort((a, b) => (visitTime(a) - visitTime(b)) * (tab === "upcoming" ? 1 : -1));
  return (
    <div className="space-y-3">
      {notices ? (
        <p className="text-xs text-slate-500">{ct("visits.latest")}</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 rounded-2xl bg-slate-100 p-1">
          {groups.map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={tab === key}
              onClick={() => setTab(key)}
              className={
                "min-h-11 min-w-0 rounded-xl px-1 text-xs font-bold [overflow-wrap:anywhere] " +
                (tab === key ? "bg-white shadow-sm" : "text-slate-500")
              }
            >
              {key === "corrections" ? ct("corr.list") : ct("visits." + key)} (
              {
                bookings.filter((b) =>
                  key === "corrections"
                    ? b.correctionOf || b.correction?.state === "available"
                    : groupVisit(b, now) === key,
                ).length
              }
              )
            </button>
          ))}
        </div>
      )}
      {!items.length && (
        <EmptyState title={ct("visits.empty")} action={<CatalogButton />} icon={CalendarDays} compact />
      )}
      {items.map((b) =>
        notices ? (
          <div key={b.id} className="space-y-2">
            <button
              type="button"
              aria-expanded={expanded === b.id}
              onClick={() => {
                onRead?.(b.id, b.updatedAt || b.createdAt);
                setExpanded(expanded === b.id ? "" : b.id);
              }}
              className="flex w-full items-center gap-3 rounded-2xl border border-slate-200 p-3 text-left text-sm [overflow-wrap:anywhere]"
            >
              <Bell
                className={
                  "shrink-0 rounded-lg p-1 " +
                  (seen[b.id] === (b.updatedAt || b.createdAt) ? "bg-slate-100" : "bg-brand-primary")
                }
                size={26}
              />
              <span className="min-w-0 flex-1">
                <strong>
                  {b.salonName} · {ct(b.status ?? "Gözlənilir")}
                </strong>
                <span className="block">
                  {b.service} · {b.date.split("-").reverse().join(".")} · {b.time}
                </span>
              </span>
              {seen[b.id] !== (b.updatedAt || b.createdAt) && (
                <span
                  className="size-2 shrink-0 rounded-full bg-lime-500"
                  role="img"
                  aria-label={ct("clientNav.unread")}
                />
              )}
              <ChevronDown size={16} className={expanded === b.id ? "rotate-180" : ""} />
            </button>
            {expanded === b.id && <BookingCard booking={b} now={now} />}
          </div>
        ) : (
          <BookingCard key={b.id} booking={b} now={now} />
        ),
      )}
    </div>
  );
}
export default function BookingsModal() {
  const ct = useCustomerText(),
    { modal, closeModal } = useCustomer();
  return (
    <Dialog
      open={modal === "bookings"}
      onOpenChange={(open) => {
        if (!open) closeModal();
      }}
    >
      <DialogContent className="customer-drawer" overlayClassName="customer-overlay">
        <DialogHeader className="border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <span className="flex size-9 items-center justify-center rounded-xl bg-lime-50 text-lime-700">
              <CalendarDays size={19} />
            </span>
            <DialogTitle className="text-xl font-bold text-slate-900">{ct("ui.myBookings")}</DialogTitle>
          </div>
          <p className="text-xs text-slate-500">{ct("ui.trackYourBookingsAndTheirStatus")}</p>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto pb-2">
          <VisitList />
        </div>
      </DialogContent>
    </Dialog>
  );
}
