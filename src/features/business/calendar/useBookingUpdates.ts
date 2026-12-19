import { useEffect, useEffectEvent } from "react";
import { BOOKING_CHANGED_EVENT, type BookingChangedDetail } from "./bookingRealtime";

export function useBookingUpdates(
  businessId: string | undefined,
  refresh: () => Promise<void> | void,
  financial = false,
) {
  const run = useEffectEvent(refresh);
  useEffect(() => {
    if (!businessId) return;
    let timer: number | undefined;
    let active = true;
    let loading = false;
    let pending = false;
    const update = async () => {
      if (loading) {
        pending = true;
        return;
      }
      loading = true;
      try {
        await run();
      } catch {
        /* Keep the last snapshot on transient network errors. */
      } finally {
        loading = false;
        if (active && pending) {
          pending = false;
          void update();
        }
      }
    };
    const onChange = (event: Event) => {
      const detail = (event as CustomEvent<BookingChangedDetail>).detail;
      if (detail?.businessId !== businessId) return;
      if (financial && !["checkout", "sync", "updated", "deleted"].includes(detail.action)) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(update, 200);
    };
    window.addEventListener(BOOKING_CHANGED_EVENT, onChange);
    return () => {
      active = false;
      window.clearTimeout(timer);
      window.removeEventListener(BOOKING_CHANGED_EVENT, onChange);
    };
  }, [businessId, financial]);
}
