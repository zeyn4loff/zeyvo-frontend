import BusinessEntryDialog from "../components/BusinessEntryDialog";
import EmptyState from "../../../components/common/EmptyState";
import { useState } from "react";
import { Pencil, Search, CalendarDays, Filter, X, Check } from "lucide-react";
import type { Booking, BookingStatus } from "./bookings";
import { bookingColor } from "./calendarAppearance";
import { minutes, prettyDate, weekDates } from "./calendarDates";
import BusinessStatusBadge from "../components/BusinessStatusBadge";
import type { StaffMember, StaffRole } from "../staff/staff";
import { useCustomerText } from "@/features/locale/customerText";
import LocalizedText from "@/features/locale/LocalizedText";

export type CalendarView = "daily" | "weekly" | "pending" | "corrections";
export type EditingBooking = {
  waitId?: string;
  waiting?: { clientName: string; phone: string; clientId?: string };
  repeat?: Booking;
  booking?: Booking;
  date: string;
  time: string;
  staffId?: string;
};

const statusTone: Record<BookingStatus, "warning" | "info" | "success" | "neutral"> = {
  Gözlənilir: "warning",
  Təsdiqləndi: "info",
  Gəldi: "warning",
  "Xidmət göstərilir": "info",
  Tamamlandı: "success",
  Gəlmədi: "neutral",
  "Ləğv edildi": "neutral",
};

type BookingActions = {
  onEdit: (booking: Booking) => void;
  onStatus: (id: string, status: BookingStatus) => void;
};

function BookingCard({ booking, onEdit, onStatus }: { booking: Booking } & BookingActions) {
  const t = useCustomerText();
  return (
    <article
      className="rounded-xl border border-slate-200 border-l-4 bg-white p-3 shadow-sm"
      style={{ borderLeftColor: bookingColor(booking) }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <strong className="break-words text-sm">{booking.clientName}</strong>
            <BusinessStatusBadge tone={statusTone[booking.status]}>{booking.status}</BusinessStatusBadge>
          </div>
          <p className="mt-1 break-words text-xs text-slate-600">
            {booking.correctionOf && (
              <span className="rounded-md bg-violet-100 px-1 text-violet-900">{t("corr.title")} </span>
            )}
            {booking.service} · {booking.masterName}
          </p>
          <p className="mt-1 text-xs font-semibold text-slate-600">
            {booking.time} · {booking.durationMinutes} {t("ui.min5")} · {booking.price} ₼
          </p>
        </div>
        <button
          type="button"
          onClick={() => onEdit(booking)}
          aria-label={`${booking.clientName} ${t("ui.editBooking")}`}
          className="flex size-10 sm:size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200"
        >
          <Pencil size={16} />
        </button>
      </div>
      {booking.source === "online" && (
        <p className="mt-2 text-[11px] font-semibold text-amber-700">{t("ui.onlineRequest")}</p>
      )}
      {booking.status === "Gözlənilir" && (
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onStatus(booking.id, "Təsdiqləndi")}
            className="min-h-10 sm:min-h-9 cursor-pointer rounded-lg bg-brand-primary px-3 text-xs font-bold"
          >
            {t("ui.confirm2")}
          </button>
          <button
            type="button"
            onClick={() => onStatus(booking.id, "Ləğv edildi")}
            className="min-h-10 sm:min-h-9 cursor-pointer rounded-lg bg-slate-100 px-3 text-xs font-semibold"
          >
            {t("ui.cancel")}
          </button>
        </div>
      )}
    </article>
  );
}

function MasterAvatar({ name, src }: { name: string; src?: string }) {
  const [failed, setFailed] = useState(false);
  const initials = name
    .split(/\s+/)
    .map((part) => part[0])
    .filter(Boolean)
    .join("")
    .slice(0, 2)
    .toLocaleUpperCase("az-AZ");
  return (
    <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-100 text-xs font-bold text-slate-700 shadow-sm ring-1 ring-black/5">
      {src && !failed ? (
        <img src={src} alt="" onError={() => setFailed(true)} className="size-full object-cover" />
      ) : (
        initials
      )}
    </span>
  );
}

export function DailyView({
  labels,
  date,
  bookings,
  masters,
  staff,
  roles,
  onEdit,
  onStatus,
  onCreate,
}: {
  date: string;
  bookings: Booking[];
  labels: Map<string, string>;
  masters: string[];
  staff: StaffMember[];
  roles: StaffRole[];
  onCreate: (time: string, masterName: string) => void;
} & BookingActions) {
  const translateUi = useCustomerText();
  const t = useCustomerText();
  const startHour = Math.min(8, ...bookings.map((b) => Math.floor(minutes(b.time) / 60)));
  const hourCount =
    Math.max(22, ...bookings.map((b) => Math.ceil((minutes(b.time) + b.durationMinutes) / 60))) - startHour;
  const gridStyle = {
    minWidth: Math.max(860, 80 + masters.length * 220),
    gridTemplateColumns: `80px repeat(${masters.length}, minmax(220px, 1fr))`,
  };
  return (
    <section className="space-y-3">
      <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 sm:p-4">
        <h2 className="text-sm font-bold">
          {prettyDate(date)} · {t("ui.dailyBookings")}
        </h2>
        <div className="space-y-2 lg:hidden">
          {bookings.map((booking) => (
            <BookingCard key={booking.id} booking={booking} onEdit={onEdit} onStatus={onStatus} />
          ))}
          {!bookings.length && (
            <EmptyState
              title={translateUi("ui.noBookingsOnThisDate")}
              description={translateUi("ui.chooseAnotherDateOrAddABooking")}
              icon={CalendarDays}
              compact
            />
          )}
        </div>
        <div className="hidden max-h-[690px] overflow-auto rounded-xl border border-slate-200 lg:block">
          <div className="sticky top-0 z-10 grid bg-slate-50 text-xs font-bold" style={gridStyle}>
            <span className="border-r border-slate-200 p-3">{t("ui.time2")}</span>
            {masters.map((name) => {
              const member = staff.find((person) => person.id === name);
              const role = roles.find((item) => item.id === member?.roleId)?.name ?? "Mütəxəssis";
              return (
                <span
                  key={name}
                  className="flex min-w-0 items-center gap-2.5 border-r border-slate-200 p-2.5 sm:p-3"
                >
                  <MasterAvatar name={labels.get(name) ?? name} src={member?.avatar} />
                  <span className="min-w-0">
                    <strong className="block truncate text-xs text-slate-900">{labels.get(name)}</strong>
                    <small className="block truncate font-normal text-slate-400">
                      {t(role)} ·{" "}
                      {bookings.filter((booking) => (booking.staffId ?? booking.masterName) === name).length}{" "}
                      {t("ui.bookings")}
                    </small>
                  </span>
                </span>
              );
            })}
          </div>
          <div className="grid" style={gridStyle}>
            <div>
              {Array.from({ length: hourCount }, (_, index) => (
                <div
                  key={index}
                  className="h-16 border-r border-t border-slate-100 p-2 text-xs text-slate-400"
                >
                  {String(index + startHour).padStart(2, "0")}:00
                </div>
              ))}
            </div>
            {masters.map((name) => (
              <div
                key={name}
                className="relative border-r border-slate-200"
                style={{ height: hourCount * 64 }}
              >
                <div className="absolute inset-0">
                  {Array.from({ length: hourCount }, (_, index) => {
                    const time = `${String(index + startHour).padStart(2, "0")}:00`;
                    return (
                      <button
                        key={index}
                        type="button"
                        onClick={() => onCreate(time, name)}
                        aria-label={`${labels.get(name)} ${t("ui.for")} ${time} ${t("ui.addBooking")}`}
                        className="group block h-16 w-full cursor-pointer border-t border-slate-100 text-center text-[11px] font-semibold text-amber-800 hover:bg-amber-50 focus-visible:bg-amber-50 focus-visible:outline-2 focus-visible:outline-amber-400"
                      >
                        <span className="opacity-50 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                          {t("ui.booking")}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {bookings
                  .filter((booking) => (booking.staffId ?? booking.masterName) === name)
                  .map((booking) => (
                    <button
                      key={booking.id}
                      type="button"
                      onClick={() => onEdit(booking)}
                      style={{
                        top: `${((minutes(booking.time) - startHour * 60) / 60) * 64}px`,
                        height: `${Math.max(34, (booking.durationMinutes / 60) * 64)}px`,
                        borderColor: bookingColor(booking),
                        backgroundColor: `${bookingColor(booking)}66`,
                      }}
                      className={`absolute inset-x-1 z-[1] overflow-hidden rounded-lg border p-1.5 text-left text-[11px] ${booking.status === "Ləğv edildi" ? "opacity-45" : ""}`}
                    >
                      <strong className="block truncate">
                        {booking.time} {booking.clientName}
                      </strong>
                      <span className="block truncate">
                        {booking.correctionOf && (
                          <span className="rounded-md bg-violet-100 px-1 text-violet-900">
                            {t("corr.title")}{" "}
                          </span>
                        )}
                        {booking.service}
                      </span>
                    </button>
                  ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function WeeklyView({
  date,
  bookings,
  onSelectDay,
  onEdit,
}: {
  date: string;
  bookings: Booking[];
  onSelectDay: (date: string) => void;
  onEdit: (booking: Booking) => void;
}) {
  const t = useCustomerText();
  const week = weekDates(date);
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-4">
      <h2 className="mb-3 text-sm font-bold">
        {prettyDate(week[0])} – {prettyDate(week[6])}
      </h2>
      <div className="max-w-full overflow-x-auto">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:min-w-[980px] lg:grid-cols-7 lg:gap-3">
          {week.map((day) => {
            const dayBookings = bookings
              .filter((booking) => booking.date === day)
              .sort((a, b) => a.time.localeCompare(b.time));
            return (
              <div
                key={day}
                className={`flex lg:min-h-[340px] min-w-0 flex-col rounded-xl border p-3 ${day === date ? "border-brand-primary bg-amber-50/40" : "border-slate-200 bg-slate-50/70"}`}
              >
                <button
                  type="button"
                  onClick={() => onSelectDay(day)}
                  className="flex min-h-10 w-full cursor-pointer items-center justify-between lg:mb-2 lg:border-b lg:border-slate-200 lg:pb-2 text-left text-xs font-bold hover:underline"
                >
                  <span>{prettyDate(day, true)}</span>
                  <span className="flex size-5 items-center justify-center rounded-full bg-slate-200 text-[10px]">
                    {dayBookings.length}
                  </span>
                </button>
                <div className="space-y-2">
                  {dayBookings.map((booking) => (
                    <button
                      key={booking.id}
                      type="button"
                      onClick={() => onEdit(booking)}
                      style={{
                        borderLeftColor: bookingColor(booking),
                        backgroundColor: `${bookingColor(booking)}33`,
                      }}
                      className="w-full cursor-pointer overflow-hidden rounded-xl border border-slate-200 border-l-4 p-2 text-left text-[11px] shadow-sm hover:shadow-md"
                    >
                      <span className="flex items-center justify-between gap-1">
                        <strong className="font-mono">{booking.time}</strong>
                        <BusinessStatusBadge tone={statusTone[booking.status]}>
                          {booking.status}
                        </BusinessStatusBadge>
                      </span>
                      <span className="mt-1 flex items-center justify-between gap-1">
                        <strong className="truncate">{booking.clientName}</strong>
                        <b className="shrink-0 font-mono">{booking.price} ₼</b>
                      </span>
                      <span className="mt-1 block truncate text-slate-600">
                        {booking.correctionOf && (
                          <span className="rounded-md bg-violet-100 px-1 text-violet-900">
                            {t("corr.title")}{" "}
                          </span>
                        )}
                        {booking.service}
                      </span>
                      <span className="mt-1 block truncate border-t border-slate-200 pt-1 text-slate-500">
                        {booking.phone || booking.masterName}
                      </span>
                    </button>
                  ))}
                  {!dayBookings.length && (
                    <p className="hidden lg:block py-3 text-center text-[11px] text-slate-400">
                      {t("ui.noBookings")}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function PendingBookingRow({ booking, onEdit, onStatus }: { booking: Booking } & BookingActions) {
  const translateUi = useCustomerText();
  const t = useCustomerText();
  const pending = booking.status === "Gözlənilir";
  const cell = "min-w-0 lg:px-4 lg:py-3";
  return (
    <tr className={`request-card lg:table-row ${pending ? "lg:bg-amber-50/20" : ""}`}>
      <td data-label={t("ui.dateTime")} className={cell}>
        <strong className="block tabular-nums">{booking.date.split("-").reverse().join(".")}</strong>
        <span className="font-mono text-slate-500">{booking.time}</span>
      </td>
      <td data-label={t("ui.customer")} className={cell}>
        <strong>{booking.clientName}</strong>
        <a href={`tel:${booking.phone}`} className="block text-slate-500">
          {booking.phone}
        </a>
      </td>
      <td data-label={t("ui.serviceSpecialist")} className={cell}>
        <strong>
          {booking.correctionOf && (
            <span className="rounded-md bg-violet-100 px-1 text-violet-900">{t("corr.title")} </span>
          )}
          {booking.service}
        </strong>
        <span className="block text-slate-500">
          {t("booking.staff")}: {booking.masterName || t("booking.any")}
        </span>
        {booking.note && (
          <span className="block break-words text-slate-400">
            {t("ui.note2")}: {booking.note}
          </span>
        )}
      </td>
      <td data-label={t("ui.amountDuration")} className={cell}>
        <strong>{booking.price.toFixed(2)} ₼</strong>
        <span className="block text-slate-500">
          {booking.durationMinutes} {t("ui.min5")}
        </span>
      </td>
      <td data-label={t("ui.status3")} className={cell}>
        <BusinessStatusBadge tone={statusTone[booking.status]}>
          {pending
            ? translateUi("ui.awaitingConfirmation3")
            : booking.status === "Təsdiqləndi"
              ? translateUi("ui.confirmed3")
              : translateUi(booking.status)}
        </BusinessStatusBadge>
        <span className="mt-1 block text-[10px] text-blue-600">
          {t(booking.source === "online" ? "ui.onlineBooking" : "ui.addedManually")}
        </span>
      </td>
      <td data-label={t("ui.action")} className={cell}>
        <div className="flex flex-wrap items-center gap-1.5">
          {pending && (
            <button
              type="button"
              onClick={() => onStatus(booking.id, "Təsdiqləndi")}
              className="min-h-9 rounded-xl bg-brand-primary px-3 py-2 font-bold"
            >
              {t("ui.confirm")}
            </button>
          )}
          <button
            type="button"
            onClick={() => onEdit(booking)}
            className="min-h-9 rounded-xl bg-slate-100 px-3 py-2 font-semibold"
          >
            {t(pending ? "ui.edit3" : "ui.view")}
          </button>
          {pending && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm(`${booking.clientName} ${t("ui.sentABookingRequestDeclineIt")}`))
                  onStatus(booking.id, "Ləğv edildi");
              }}
              className="min-h-9 rounded-xl bg-rose-50 px-3 py-2 font-semibold text-rose-700"
            >
              {t("ui.cancel2")}
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}

export function PendingView({
  bookings,
  search,
  onSearch,
  onEdit,
  onStatus,
}: { bookings: Booking[]; search: string; onSearch: (value: string) => void } & BookingActions) {
  const translateUi = useCustomerText();
  const t = useCustomerText();
  const [status, setStatus] = useState("all");
  const [date, setDate] = useState("all");
  const [master, setMaster] = useState("all");
  const [sort, setSort] = useState("soonest");
  const [filterOpen, setFilterOpen] = useState(false);
  const [draft, setDraft] = useState({ status: "all", date: "all", master: "all", sort: "soonest" });
  const [page, setPage] = useState(1);
  const today = new Date();
  const key = (value: Date) =>
    `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
  const todayKey = key(today);
  const tomorrowKey = key(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1));
  const weekStart = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - ((today.getDay() + 6) % 7),
  );
  const weekEndKey = key(new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + 6));
  const weekStartKey = key(weekStart);
  const requests = bookings.filter(
    (booking) => booking.source === "online" || booking.status === "Gözlənilir",
  );
  const q = search.trim().toLocaleLowerCase("az");
  const online = requests
    .filter(
      (booking) =>
        (status === "all" || booking.status === status) &&
        (master === "all" || (booking.staffId ?? booking.masterName) === master) &&
        (date === "all" ||
          (date === "today" && booking.date === todayKey) ||
          (date === "tomorrow" && booking.date === tomorrowKey) ||
          (date === "week" && booking.date >= weekStartKey && booking.date <= weekEndKey)) &&
        (!q ||
          [booking.clientName, booking.phone, booking.service, booking.masterName].some((value) =>
            value?.toLocaleLowerCase("az").includes(q),
          )),
    )
    .sort((a, b) =>
      sort === "newest"
        ? `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`)
        : sort === "price-high"
          ? b.price - a.price
          : sort === "price-low"
            ? a.price - b.price
            : sort === "name"
              ? a.clientName.localeCompare(b.clientName, "az")
              : `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`),
    );
  const totalPages = Math.max(1, Math.ceil(online.length / 10));
  const shown = online.slice((Math.min(page, totalPages) - 1) * 10, Math.min(page, totalPages) * 10);

  const reset = () => {
    setStatus("all");
    setDate("all");
    setMaster("all");
    setSort("soonest");
    onSearch("");
    setPage(1);
  };
  const chooseTab = (next: "all" | "pending" | "today" | "confirmed") => {
    setStatus(next === "all" ? "all" : next === "confirmed" ? "Təsdiqləndi" : "Gözlənilir");
    setDate(next === "today" ? "today" : "all");
    setPage(1);
  };
  const tab =
    status === "Gözlənilir" && date === "today"
      ? "today"
      : status === "Gözlənilir" && date === "all"
        ? "pending"
        : status === "Təsdiqləndi" && date === "all"
          ? "confirmed"
          : status === "all" && date === "all"
            ? "all"
            : "custom";
  const activeCount =
    (tab === "custom" ? Number(status !== "all") + Number(date !== "all") : 0) +
    Number(master !== "all") +
    Number(sort !== "soonest");
  const chip = (label: string, clear: () => void) => (
    <span className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 px-2.5 py-1 text-[11px] font-semibold">
      <LocalizedText value={label} />
      <button
        type="button"
        aria-label={`${label} ${t("ui.removeFilter")}`}
        onClick={() => {
          clear();
          setPage(1);
        }}
        className="rounded p-0.5 hover:bg-slate-200"
      >
        <X size={12} />
      </button>
    </span>
  );
  return (
    <section className="requests space-y-3 lg:space-y-5 lg:rounded-2xl lg:border lg:border-slate-200 lg:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 lg:border-b lg:border-slate-100 lg:pb-4">
        <div>
          <h2 className="text-base font-bold">
            <span className="sr-only lg:not-sr-only">{t("ui.onlineRequestsAndPendingBookings")}</span>{" "}
            <span className="rounded-full border border-amber-200 bg-amber-100 px-2 py-0.5 text-xs text-amber-900">
              {requests.filter((booking) => booking.status === "Gözlənilir").length}{" "}
              {t("ui.awaitingConfirmation")}
            </span>
          </h2>
          <p className="hidden lg:block mt-1 text-xs text-slate-500">
            {t("ui.onlineRequestsAndManuallyCreatedBookingsAwaiting")}
          </p>
        </div>
        <span className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
          {t("ui.totalAmount")}: <b>{online.reduce((sum, booking) => sum + booking.price, 0).toFixed(2)} ₼</b>
        </span>
      </div>
      <div className="max-w-full overflow-x-auto">
        <div className="grid grid-cols-2 gap-1 lg:inline-flex rounded-2xl bg-slate-100 p-1 text-xs font-semibold">
          {(
            [
              { value: "all", label: t("ui.allRequests"), count: requests.length },
              {
                value: "pending",
                label: t("ui.awaitingConfirmation2"),
                count: requests.filter((booking) => booking.status === "Gözlənilir").length,
              },
              {
                value: "today",
                label: t("ui.today3"),
                count: requests.filter(
                  (booking) => booking.status === "Gözlənilir" && booking.date === todayKey,
                ).length,
              },
              {
                value: "confirmed",
                label: t("ui.confirmed"),
                count: requests.filter((booking) => booking.status === "Təsdiqləndi").length,
              },
            ] as const
          ).map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={tab === item.value}
              onClick={() => chooseTab(item.value)}
              className={`min-h-10 lg:min-h-9 lg:whitespace-nowrap rounded-xl px-1 lg:px-3.5 ${tab === item.value ? "bg-white font-bold shadow-sm" : "text-slate-600"}`}
            >
              <span className="lg:hidden">
                {t(
                  item.value === "pending"
                    ? "calendar.waiting"
                    : item.value === "today"
                      ? "ui.today2"
                      : "calendar." + item.value,
                )}{" "}
                ({item.count})
              </span>
              <span className="hidden lg:inline">
                {item.label} ({item.count})
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="flex gap-2">
        <label className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-2xl border border-slate-200 px-3.5">
          <Search size={16} className="shrink-0 text-slate-400" />
          <input
            aria-label={t("ui.searchRequests")}
            value={search}
            onChange={(event) => {
              onSearch(event.target.value);
              setPage(1);
            }}
            placeholder={t("calendar.search")}
            className="min-w-0 flex-1 text-xs outline-none"
          />
          {search && (
            <button type="button" aria-label={t("ui.clearSearch")} onClick={() => onSearch("")}>
              <X size={15} />
            </button>
          )}
        </label>
        <button
          type="button"
          aria-label={t("ui.filters")}
          onClick={() => {
            setDraft({ status, date, master, sort });
            setFilterOpen(true);
          }}
          className="flex min-h-11 shrink-0 items-center gap-2 rounded-2xl border border-slate-200 px-3.5 text-xs font-semibold"
        >
          <Filter size={16} />
          <span className="hidden sm:inline">{t("ui.filters")}</span>
          {activeCount > 0 && (
            <span className="flex size-5 items-center justify-center rounded-full bg-slate-900 text-[10px] text-white">
              {activeCount}
            </span>
          )}
        </button>
      </div>
      {(activeCount > 0 || search) && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] text-slate-400">{t("ui.active2")}:</span>
          {search && chip(`${t("ui.search")}: ${search}`, () => onSearch(""))}
          {tab === "custom" &&
            status !== "all" &&
            chip(`${t("ui.status3")}: ${t(status)}`, () => setStatus("all"))}
          {tab === "custom" &&
            date !== "all" &&
            chip(
              `${t("ui.date3")}: ${t(date === "today" ? "ui.today3" : date === "tomorrow" ? "ui.tomorrow" : "ui.thisWeek")}`,
              () => setDate("all"),
            )}
          {master !== "all" &&
            chip(
              `${t("booking.staff")}: ${requests.find((b) => (b.staffId ?? b.masterName) === master)?.masterName ?? t("booking.any")}`,
              () => setMaster("all"),
            )}
          {sort !== "soonest" && chip(t("ui.sorting"), () => setSort("soonest"))}
          <button type="button" onClick={reset} className="text-xs font-semibold text-rose-600">
            {t("ui.resetFilters")}
          </button>
        </div>
      )}
      {shown.length ? (
        <div className="max-w-full lg:overflow-x-auto lg:rounded-2xl lg:border lg:border-slate-200">
          <table className="block w-full text-left text-xs lg:table lg:min-w-[850px]">
            <thead className="hidden bg-slate-50 text-slate-500 lg:table-header-group">
              <tr>
                {["Tarix & Vaxt", "Müştəri", "Xidmət & Usta", "Məbləğ & Müddət", "Status", "Əməliyyat"].map(
                  (label) => (
                    <th key={label} className="px-4 py-3 font-semibold">
                      {t(label)}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody className="grid grid-cols-1 gap-3 lg:table-row-group lg:divide-y lg:divide-slate-100">
              {shown.map((booking) => (
                <PendingBookingRow key={booking.id} booking={booking} onEdit={onEdit} onStatus={onStatus} />
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          title={translateUi("ui.noRequestsFound")}
          description={translateUi("ui.noOnlineBookingRequestsMatchTheFilters")}
          icon={CalendarDays}
          compact
        />
      )}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
            className="min-h-10 rounded-xl bg-slate-100 px-3 text-xs font-bold disabled:opacity-40"
          >
            {t("ui.previous2")}
          </button>
          <span className="text-xs">
            {Math.min(page, totalPages)} / {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
            className="min-h-10 rounded-xl bg-slate-100 px-3 text-xs font-bold disabled:opacity-40"
          >
            {t("ui.next2")}
          </button>
        </div>
      )}
      {filterOpen && (
        <BusinessEntryDialog
          width="compact"
          title="ui.requestFilters"
          description="ui.statusDateExpertAndRankingCriteria"
          onClose={() => setFilterOpen(false)}
          footer={
            <>
              {" "}
              <button
                type="button"
                onClick={() => setDraft({ status: "all", date: "all", master: "all", sort: "soonest" })}
                className="min-h-10 rounded-xl bg-slate-100 px-4 text-xs font-semibold"
              >
                <LocalizedText value={"ui.reset"} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setStatus(draft.status);
                  setDate(draft.date);
                  setMaster(draft.master);
                  setSort(draft.sort);
                  setPage(1);
                  setFilterOpen(false);
                }}
                className="flex min-h-10 items-center gap-2 rounded-xl bg-brand-primary px-4 text-xs font-bold"
              >
                <Check size={15} />
                <LocalizedText value={"ui.applyFilters"} />
              </button>{" "}
            </>
          }
        >
          {" "}
          <div className="space-y-4 text-xs">
            <div>
              <p className="mb-2 font-semibold">
                <LocalizedText value={"ui.requestStatus"} />
              </p>
              <div className="grid grid-cols-2 gap-2">
                {[
                  ["all", "Bütün statuslar"],
                  ["Gözlənilir", "Təsdiq gözləyir"],
                  ["Təsdiqləndi", "Təsdiqlənib"],
                  ["Ləğv edildi", "İmtina edilib"],
                ].map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setDraft({ ...draft, status: value })}
                    className={`min-h-10 rounded-xl border px-2 font-semibold ${draft.status === value ? "border-slate-900 bg-amber-50" : "border-slate-200 bg-slate-50"}`}
                  >
                    <LocalizedText value={label} />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 font-semibold">
                <LocalizedText value={"ui.dateAndPeriod"} />
              </p>
              <div className="grid grid-cols-2 gap-2">
                {[
                  ["all", "Bütün tarixlər"],
                  ["today", "Bugünkü"],
                  ["tomorrow", "Sabahkı"],
                  ["week", "Bu həftə"],
                ].map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setDraft({ ...draft, date: value })}
                    className={`min-h-10 rounded-xl border px-2 font-semibold ${draft.date === value ? "border-slate-900 bg-amber-50" : "border-slate-200 bg-slate-50"}`}
                  >
                    <LocalizedText value={label} />
                  </button>
                ))}
              </div>
            </div>
            <label className="block font-semibold">
              <LocalizedText value={"ui.designatedSpecialist"} />
              <select
                value={draft.master}
                onChange={(event) => setDraft({ ...draft, master: event.target.value })}
                className="mt-2 min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3"
              >
                <option value="all">{translateUi("ui.allSpecialists")}</option>
                {[
                  ...new Map(
                    requests.map((booking) => [booking.staffId ?? booking.masterName, booking.masterName]),
                  ),
                ].map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block font-semibold">
              <LocalizedText value={"ui.sortOrder"} />
              <select
                value={draft.sort}
                onChange={(event) => setDraft({ ...draft, sort: event.target.value })}
                className="mt-2 min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3"
              >
                <option value="soonest">{translateUi("ui.dateAndTimeEarliestFirst")}</option>
                <option value="newest">{translateUi("ui.dateAndTimeLatestFirst")}</option>
                <option value="price-high">{translateUi("ui.highPrice")}</option>
                <option value="price-low">{translateUi("ui.lowPrice")}</option>
                <option value="name">{translateUi("ui.nameAZ")}</option>
              </select>
            </label>
          </div>
        </BusinessEntryDialog>
      )}{" "}
    </section>
  );
}
