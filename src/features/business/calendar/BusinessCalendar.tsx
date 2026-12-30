import Corrections from "./Corrections";
import { Waitlist } from "./Waitlist";
import BusinessFormDialog from "../components/BusinessFormDialog";
import PosReceipt from "../pos/PosReceipt";
import type { PosSale } from "../pos/pos";
import type { CheckoutCart } from "./bookingApi";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import BusinessDatePicker from "../components/BusinessDatePicker";
import type { BusinessSession } from "../auth/businessSession";
import { BusinessTabButton, BusinessTabRail } from "../components/BusinessTabs";
import { useStaff } from "../staff/useStaff";
import BookingDialog from "./BookingDialog";
import { addDays, localDate, type Booking, type BookingStatus } from "./bookings";
import { DailyView, PendingView, WeeklyView, type CalendarView, type EditingBooking } from "./CalendarViews";
import { useBookings } from "./useBookings";
import { useActiveBusinessContext } from "../directory/activeContext";
import { useServices } from "../services/useServices";
import { readBusinesses } from "../directory/businesses";
import BookingCheckoutDialog from "./BookingCheckoutDialog";
import type { PaymentMethod } from "../pos/pos";
import { showToast } from "@/components/common/toast";
import MasterFilter from "./MasterFilter";
import {
  checkoutBookingRecord,
  deleteBookingRecord,
  saveBookingRecord,
  setBookingStatusRecord,
} from "./bookingApi";
import { useClients } from "../clients/useClients";
import { useFinance } from "../finance/useFinance";
import { useCustomerText } from "@/features/locale/customerText";

export default function BusinessCalendar({
  session,
  target,
}: {
  session: BusinessSession;
  target?: { bookingId?: string; businessId?: string } | null;
}) {
  const [date, setDate] = useState(localDate);
  const [view, setView] = useState<CalendarView>("daily");
  const [editing, setEditing] = useState<EditingBooking | null>(null);
  const [pendingTarget, setPendingTarget] = useState(target?.bookingId);
  const t = useCustomerText();
  const {
    bookings,
    refresh: refreshBookings,
    loading: bookingsLoading,
    error: bookingsError,
  } = useBookings(
    session,
    view === "pending" || view === "corrections" || editing || pendingTarget ? undefined : date,
  );
  const { clients, refresh: refreshClients } = useClients(session);
  const { data: financeData } = useFinance(session);
  const { data: serviceData } = useServices(session);
  const activeBusiness = useActiveBusinessContext(session);
  const branchId =
    activeBusiness?.type === "individual"
      ? (readBusinesses(session).find((item) => item.id === activeBusiness.businessId)?.primaryBranchId ??
        activeBusiness.branchId)
      : activeBusiness?.branchId;
  const scopedBookings = bookings.filter(
    (booking) =>
      (booking.businessId ?? activeBusiness?.businessId) === activeBusiness?.businessId &&
      (!booking.branchId || booking.branchId === branchId),
  );

  const [master, setMaster] = useState("all");
  const [search, setSearch] = useState("");

  const [actionError, setActionError] = useState("");
  const [combinedReceipt, setCombinedReceipt] = useState<PosSale | null>(null);
  const [pendingCheckout, setPendingCheckout] = useState<Booking | null>(null);
  const [checkoutMethod, setCheckoutMethod] = useState<PaymentMethod>("cash");

  if (pendingTarget && activeBusiness && !bookingsLoading && !bookingsError) {
    const match =
      target?.businessId === activeBusiness.businessId &&
      scopedBookings.find((item) => item.id === pendingTarget);
    setPendingTarget(undefined);
    if (match) {
      setDate(match.date);
      setEditing({ booking: match, date: match.date, time: match.time });
    } else setActionError(t("ui.bookingNotFound"));
  }

  // Current staff appears in new bookings; historical names remain visible.
  const { data: staffData } = useStaff(session);
  const activeStaff = staffData.members.filter(
    (person) => person.status !== "dismissed" && person.branchId === branchId,
  );
  const activeMasters = activeStaff.map((person) => person.id);
  const masters = [
    ...new Set([
      ...activeMasters,
      ...scopedBookings.map((booking) => booking.staffId ?? booking.masterName).filter(Boolean),
    ]),
  ];
  const labels = new Map(scopedBookings.map((b) => [b.staffId ?? b.masterName, b.masterName]));
  for (const member of activeStaff) labels.set(member.id, member.name);
  const visibleMasters = master === "all" ? masters : [master];
  const pendingCount = scopedBookings.filter((booking) => booking.status === "Gözlənilir").length;
  const filtered = scopedBookings.filter(
    (booking) => master === "all" || (booking.staffId ?? booking.masterName) === master,
  );
  const daily = filtered
    .filter((booking) => booking.date === date)
    .sort((a, b) => a.time.localeCompare(b.time));

  function openNewBooking() {
    const targetDate = view === "pending" ? localDate() : date;
    const candidates = Array.from({ length: 56 }, (_, index) => {
      const minutes = 8 * 60 + index * 15;
      return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
    });
    const now = new Date();
    const earliest = targetDate === localDate() ? now.getHours() * 60 + now.getMinutes() : 0;
    const available = candidates
      .filter((time) => {
        const [hours, minutes] = time.split(":").map(Number);
        return hours * 60 + minutes >= earliest;
      })
      .flatMap((time) =>
        (view === "pending" || master === "all" ? activeMasters : [master]).map((staffId) => ({
          time,
          staffId,
        })),
      )
      .find(
        ({ time, staffId }) =>
          !scopedBookings.some((booking) => {
            if (
              booking.date !== targetDate ||
              (booking.staffId ?? booking.masterName) !== staffId ||
              booking.status === "Ləğv edildi"
            )
              return false;
            const start = (value: string) => {
              const [hours, minutes] = value.split(":").map(Number);
              return hours * 60 + minutes;
            };
            return (
              start(time) < start(booking.time) + booking.durationMinutes &&
              start(booking.time) < start(time) + 30
            );
          }),
      );
    setEditing({ date: targetDate, time: available?.time ?? "10:00", staffId: available?.staffId });
  }

  function editBooking(booking: Booking) {
    setEditing({ booking, date: booking.date, time: booking.time });
  }

  async function saveBooking(next: Booking, method: PaymentMethod = "cash"): Promise<string | null> {
    if (!next.clientName || !next.service || !next.masterName || !next.date || !next.time)
      return t("ui.fillInTheRequiredFields");
    if (
      !Number.isFinite(next.price) ||
      next.price < 0 ||
      !Number.isFinite(next.durationMinutes) ||
      next.durationMinutes <= 0
    )
      return t("ui.checkThePriceAndDuration");
    const previous = bookings.find((booking) => booking.id === next.id);
    if (previous?.paymentMethod && (next.price !== previous.price || next.status !== "Tamamlandı"))
      return t("ui.aSeparateCashAdjustmentIsRequiredTo");
    if (!activeBusiness) return t("ui.selectABusinessFirst");
    try {
      const completed =
        next.status === "Tamamlandı" && previous?.status !== "Tamamlandı" && !previous?.paymentMethod;
      const branchId =
        activeBusiness.type === "individual"
          ? (readBusinesses(session).find((item) => item.id === activeBusiness.businessId)?.primaryBranchId ??
            activeBusiness.branchId)
          : activeBusiness.branchId;
      const saved = await saveBookingRecord(
        activeBusiness.businessId,
        {
          ...next,
          branchId: previous?.paymentMethod || previous?.correctionOf ? previous.branchId : branchId,
          status: completed ? (previous?.status ?? "Təsdiqləndi") : next.status,
        },
        Boolean(previous),
        editing?.waitId,
      );
      await refreshBookings();
      if (completed) {
        setCheckoutMethod(method);
        setPendingCheckout(saved);
        setEditing(null);
        return null;
      }
      setEditing(null);
      setDate(saved.date);
      showToast(t(previous ? "ui.bookingUpdated" : "ui.bookingAdded"));
      return null;
    } catch (cause) {
      return cause instanceof Error ? cause.message : t("ui.couldNotSaveTheBooking");
    }
  }

  async function setBookingStatus(id: string, next: BookingStatus) {
    const booking = bookings.find((item) => item.id === id);
    if (!booking) return;
    if (booking.correctionOf && booking.status === "Tamamlandı") return;
    if (next === "Tamamlandı" && !booking.paymentMethod) {
      setCheckoutMethod("cash");
      setPendingCheckout(booking);
      return;
    }
    if (booking.paymentMethod && next !== "Tamamlandı") {
      setActionError(t("ui.aCashAdjustmentIsRequiredToChange"));
      return;
    }
    if (!activeBusiness) return;
    try {
      await setBookingStatusRecord(activeBusiness.businessId, id, next);
      await refreshBookings();
      setActionError("");
      showToast(t("ui.bookingStatusUpdated"));
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : t("ui.couldNotSaveTheStatus"));
    }
  }

  async function deleteBooking(id: string): Promise<string | null> {
    const booking = bookings.find((item) => item.id === id);
    if (booking?.paymentMethod) return t("ui.aCashAdjustmentIsRequiredBeforeDeleting");
    if (!activeBusiness) return t("ui.selectABusinessFirst");
    try {
      await deleteBookingRecord(activeBusiness.businessId, id);
      await refreshBookings();
      setEditing(null);
      setActionError("");
      showToast(t("ui.bookingDeleted"));
      return null;
    } catch (cause) {
      return cause instanceof Error ? cause.message : t("ui.couldNotDeleteTheBooking");
    }
  }

  async function confirmCheckout(
    method: PaymentMethod,
    accountId: string,
    purchase?: CheckoutCart,
  ): Promise<string | null> {
    if (!pendingCheckout) return t("ui.bookingNotFound");
    if (!activeBusiness) return t("ui.selectABusinessFirst");
    try {
      const { booking: saved, sale } = await checkoutBookingRecord(
        activeBusiness.businessId,
        pendingCheckout.id,
        method,
        accountId,
        purchase,
      );
      if (sale) {
        setCombinedReceipt(
          pendingCheckout.paymentMethod
            ? sale
            : {
                ...sale,
                serviceMethod: saved.paymentMethod,
                serviceAmount: saved.price,
                subtotal: sale.subtotal + saved.price,
                total: Math.round((sale.total + saved.price) * 100) / 100,
                lines: [
                  {
                    productId: saved.id,
                    name: saved.service,
                    sku: "",
                    price: saved.price,
                    total: saved.price,
                    quantity: 1,
                  },
                  ...sale.lines,
                ],
              },
        );
        window.dispatchEvent(new Event("zeyvo-pos-sale"));
      }
      void Promise.allSettled([refreshBookings(), refreshClients()]);
      setDate(saved.date);
      if (saved.correction?.state === "available" && !sale) editBooking(saved);
      setPendingCheckout(null);
      setActionError("");
      showToast(t("ui.bookingAndPaymentRecorded"));
      return null;
    } catch (cause) {
      return cause instanceof Error ? cause.message : t("ui.couldNotSaveThePayment");
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4 px-3 py-3 sm:space-y-6 sm:px-7 sm:py-7">
      <section
        data-guide="calendar.toolbar"
        className="flex flex-col gap-2 sm:gap-3 xl:flex-row xl:items-center xl:justify-between"
      >
        <div
          className={`min-w-0 items-center gap-2 ${view === "pending" || view === "corrections" ? "hidden" : "flex"}`}
        >
          <div className="flex shrink-0 items-center rounded-xl bg-slate-100 p-0.5 sm:p-1">
            <button
              type="button"
              onClick={() => setDate(addDays(date, view === "weekly" ? -7 : -1))}
              aria-label={t("ui.previousDate")}
              className="flex size-10 cursor-pointer items-center justify-center rounded-lg hover:bg-white sm:size-9"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() => setDate(localDate())}
              className="min-h-10 cursor-pointer rounded-lg px-1.5 text-[11px] font-semibold hover:bg-white sm:min-h-9 sm:px-3 sm:text-xs"
            >
              {t("ui.today2")}
            </button>
            <button
              type="button"
              onClick={() => setDate(addDays(date, view === "weekly" ? 7 : 1))}
              aria-label={t("ui.nextDate")}
              className="flex size-10 cursor-pointer items-center justify-center rounded-lg hover:bg-white sm:size-9"
            >
              <ChevronRight size={18} />
            </button>
          </div>
          <div className="min-w-0 flex-1 text-xs font-bold sm:w-44 sm:flex-none">
            <BusinessDatePicker label={t("ui.chooseADate")} value={date} onChange={setDate} />
          </div>
        </div>
        <div className="grid min-w-0 flex-1 grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap xl:justify-end">
          <div className="calendar-views col-span-full min-w-0 max-w-full max-lg:w-full">
            <BusinessTabRail>
              {(
                [
                  { value: "daily", label: t("ui.dailySpecialists") },
                  { value: "weekly", label: t("ui.weekly") },
                  { value: "corrections", label: t("corr.list") },
                  {
                    value: "pending",
                    label: `${t("ui.onlineRequests")}${pendingCount ? ` (${pendingCount})` : ""}`,
                  },
                ] as { value: CalendarView; label: string }[]
              ).map((item) => (
                <BusinessTabButton
                  key={item.value}
                  guide={item.value === "pending" ? "calendar.pending" : undefined}
                  active={view === item.value}
                  onClick={() => setView(item.value)}
                >
                  <span className="hidden sm:inline">{item.label}</span>
                  <span className="sm:hidden">
                    {t("calendar." + item.value)}
                    {item.value === "pending" && pendingCount > 0 ? " (" + pendingCount + ")" : ""}
                  </span>
                </BusinessTabButton>
              ))}
            </BusinessTabRail>
          </div>
          {view !== "pending" && (
            <MasterFilter labels={labels} masters={masters} value={master} onChange={setMaster} />
          )}
          <button
            type="button"
            data-guide="calendar.create"
            onClick={openNewBooking}
            data-wide={view === "pending"}
            className="calendar-create flex min-h-11 w-full cursor-pointer items-center justify-center gap-1 rounded-xl bg-brand-primary px-2 text-sm font-bold sm:ml-auto sm:w-auto sm:px-4 sm:text-xs"
          >
            <Plus size={16} />
            {t("ui.newBooking")}
          </button>
        </div>
      </section>

      {activeBusiness && branchId && (
        <Waitlist
          key={activeBusiness.businessId + branchId + (editing?.waitId ?? "")}
          businessId={activeBusiness.businessId}
          branchId={branchId}
          today={localDate()}
          book={(r) =>
            setEditing({
              date: r.preferred < localDate() ? localDate() : r.preferred,
              time: "10:00",
              waiting: { clientName: r.name, phone: r.phone },
              waitId: r.id,
            })
          }
        />
      )}
      {(actionError || bookingsError) && (
        <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
          {t(actionError || bookingsError)}
        </p>
      )}
      {bookingsLoading && (
        <div className="flex min-h-48 items-center justify-center" role="status">
          <span className="size-9 animate-spin rounded-full border-4 border-brand-primary border-t-transparent" />
          <span className="sr-only">{t("ui.loadingBookings")}</span>
        </div>
      )}
      {!bookingsLoading && (
        <>
          {view === "corrections" && activeBusiness && (
            <Corrections
              items={scopedBookings}
              master={master}
              business={activeBusiness.businessId}
              edit={editBooking}
              refresh={refreshBookings}
            />
          )}
          {view === "daily" && (
            <DailyView
              labels={labels}
              date={date}
              bookings={daily}
              masters={visibleMasters}
              staff={activeStaff}
              roles={staffData.roles}
              onEdit={editBooking}
              onStatus={setBookingStatus}
              onCreate={(time, staffId) => setEditing({ date, time, staffId })}
            />
          )}
          {view === "weekly" && (
            <WeeklyView
              date={date}
              bookings={filtered}
              onSelectDay={(day) => {
                setDate(day);
                setView("daily");
              }}
              onEdit={editBooking}
            />
          )}
          {view === "pending" && (
            <PendingView
              bookings={scopedBookings}
              search={search}
              onSearch={setSearch}
              onEdit={editBooking}
              onStatus={setBookingStatus}
            />
          )}
          {editing && (
            <BookingDialog
              onRetail={(booking) => {
                setEditing(null);
                setCheckoutMethod("cash");
                setPendingCheckout(booking);
              }}
              key={editing.booking?.id ?? `${editing.date}-${editing.time}-${editing.staffId}`}
              onCorrectionRefresh={async () => {
                setEditing(null);
                setView("corrections");
                await refreshBookings();
              }}
              initial={editing.booking}
              waiting={editing.waiting}
              repeat={editing.repeat}
              onRepeat={(previous) =>
                setEditing({
                  repeat: previous,
                  staffId: previous.staffId,
                  time: previous.time,
                  date: addDays(localDate(), 1),
                })
              }
              businessId={activeBusiness?.businessId}
              branchId={branchId}
              date={editing.date}
              time={editing.time}
              staffId={editing.staffId}
              staff={activeStaff}
              clients={clients}
              services={serviceData.services.filter(
                (item) => !item.businessId || item.businessId === activeBusiness?.businessId,
              )}
              categories={serviceData.categories}
              bookings={scopedBookings}
              onClose={() => setEditing(null)}
              onSave={saveBooking}
              onDelete={deleteBooking}
            />
          )}
          {combinedReceipt && (
            <BusinessFormDialog title={t("ui.salesReceipt")} onClose={() => setCombinedReceipt(null)}>
              <PosReceipt
                sale={combinedReceipt}
                onNewSale={() => setCombinedReceipt(null)}
                closeAfterPayment
              />
            </BusinessFormDialog>
          )}
          {pendingCheckout && (
            <BookingCheckoutDialog
              session={session}
              booking={pendingCheckout}
              accounts={financeData.accounts.filter((a) => !a.branchId || a.branchId === branchId)}
              clients={clients}
              initialMethod={checkoutMethod}
              onClose={() => setPendingCheckout(null)}
              onConfirm={confirmCheckout}
            />
          )}
        </>
      )}
    </div>
  );
}
