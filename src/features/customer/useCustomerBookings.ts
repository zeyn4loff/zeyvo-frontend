import { useEffect, useState } from "react";
import type { Customer, CustomerContextValue } from "./CustomerContext";
import { useCustomerText } from "@/features/locale/customerText";
import { showToast } from "@/components/common/toast";
import { SlotUnavailable, createServerOnlineBooking } from "./onlineBookingApi";
import { cancelCustomerBooking, fetchCustomerBookings } from "./customerBookingsApi";
import type { Booking } from "./CustomerContext";
export function useCustomerBookings(
  user: Customer | null,
  modal: CustomerContextValue["modal"],
  onCreated: () => void,
) {
  const ct = useCustomerText();
  const [bookings, setBookings] = useState<Booking[]>([]);
  useEffect(() => {
    if (!user) return;
    let active = true;
    const refresh = async () => {
      try {
        const server = await fetchCustomerBookings();
        if (!active) return;
        setBookings(server);
      } catch {
        if (active && modal === "bookings") showToast(ct("sync.failed"));
      }
    };
    void refresh();
    if (modal !== "bookings" && modal !== "profile")
      return () => {
        active = false;
      };
    const resume = () => {
      if (!document.hidden) void refresh();
    };
    const timer = window.setInterval(resume, 15000);
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("online", resume);
    return () => {
      active = false;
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
    const next = bookings.map((booking) =>
      booking.id === id ? { ...booking, status: "Ləğv edildi" as const } : booking,
    );
    setBookings(next);
    return null;
  }
  return { bookings, setBookings, addBooking, cancelBooking };
}
