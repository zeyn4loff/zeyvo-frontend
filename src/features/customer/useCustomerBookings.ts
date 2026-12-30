import { useEffect, useRef, useState } from "react";
import type { Customer, CustomerContextValue } from "./CustomerContext";
import { useCustomerText } from "@/features/locale/customerText";
import { showToast } from "@/components/common/toast";
import { SlotUnavailable, createServerOnlineBooking } from "./onlineBookingApi";
import {
  rescheduleCustomerBooking,
  cancelCustomerBooking,
  fetchCustomerBookings,
} from "./customerBookingsApi";
import type { Booking } from "./CustomerContext";
export function useCustomerBookings(
  user: Customer | null,
  modal: CustomerContextValue["modal"],
  onCreated: () => void,
) {
  const ct = useCustomerText();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const revision = useRef(0);
  useEffect(() => {
    if (!user) return;
    let active = true;
    const revisionRef = revision;
    const refresh = async () => {
      try {
        const version = ++revision.current;
        const server = await fetchCustomerBookings();
        if (!active || version !== revision.current) return;
        setBookings(server);
      } catch {
        if (active && modal === "bookings") showToast(ct("sync.failed"));
      }
    };
    void refresh();

    const resume = () => {
      if (!document.hidden) void refresh();
    };
    const timer = window.setInterval(resume, modal === "profile" || modal === "bookings" ? 15000 : 60000);
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("online", resume);
    return () => {
      active = false;
      revisionRef.current++;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("online", resume);
    };
  }, [user, modal, ct]);
  async function addBooking(booking: Omit<Booking, "id" | "createdAt">): Promise<string | null> {
    if (!booking.businessId || !booking.partnerServiceId || !booking.branchId || !booking.masterName)
      return ct("ui.chooseAServiceBranchAndSpecialist");
    try {
      const created = await createServerOnlineBooking(booking.businessId, {
        branchId: booking.branchId,
        serviceId: booking.partnerServiceId,
        masterName: booking.masterName,
        staffId: booking.staffId,
        date: booking.date,
        time: booking.time,
      });
      const fallback: Booking = { ...booking, id: created.booking.id, createdAt: new Date().toISOString() };
      setBookings((current) => [fallback, ...current]);
      try {
        setBookings(await fetchCustomerBookings());
      } catch {
        /* The created booking remains visible until refresh succeeds. */
      }
    } catch (error) {
      if (error instanceof SlotUnavailable) throw error;
      return error instanceof Error ? error.message : ct("ui.couldNotSaveTheBooking2");
    }
    onCreated();
    return null;
  }
  async function cancelBooking(id: string): Promise<string | null> {
    if (!user) return ct("ui.logInToContinue");
    const entry = bookings.find((item) => item.id === id);
    if (!entry || entry.status === "Tamamlandı" || entry.status === "Ləğv edildi")
      return ct("ui.thisBookingCannotBeCancelled");
    try {
      await cancelCustomerBooking(id);
    } catch (error) {
      return error instanceof Error ? error.message : ct("ui.couldNotCancelTheBooking");
    }
    revision.current++;
    setBookings((current) =>
      current.map((booking) =>
        booking.id === id ? { ...booking, status: "Ləğv edildi" as const } : booking,
      ),
    );
    return null;
  }
  async function rescheduleBooking(id: string, date: string, time: string, original: string) {
    await rescheduleCustomerBooking(id, date, time, original);
    const version = ++revision.current;
    setBookings((current) =>
      current.map((b) =>
        b.id === id
          ? {
              ...b,
              date,
              time,
              startsAt: undefined,
              canChange: false,
              status: "Gözlənilir",
              updatedAt: new Date().toISOString(),
            }
          : b,
      ),
    );
    try {
      const list = await fetchCustomerBookings();
      if (version === revision.current) setBookings(list);
    } catch {
      /* Polling retries the refresh. */
    }
  }
  async function refreshVisits() {
    const current = ++revision.current;
    const data = await fetchCustomerBookings();
    if (current === revision.current) setBookings(data);
  }
  return { bookings, setBookings, refreshVisits, addBooking, cancelBooking, rescheduleBooking };
}
