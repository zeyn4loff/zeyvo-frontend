import { useRef } from "react";
import { useCustomerText } from "@/features/locale/customerText";
import { useCallback, useEffect, useState } from "react";
import type { BusinessSession } from "../auth/businessSession";
import type { Booking } from "./bookings";
import { useActiveBusinessContext } from "../directory/activeContext";
import { fetchBookings } from "./bookingApi";
import { useBookingUpdates } from "./useBookingUpdates";

export function useBookings(session: BusinessSession, center?: string) {
  const errorText = useCustomerText()("calendar.loadError");
  const version = useRef(0);
  const businessId = useActiveBusinessContext(session)?.businessId;
  const key = businessId ? businessId + ":" + (center ?? "all") : undefined;
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loadedBusinessId, setLoadedBusinessId] = useState<string>();
  const [error, setError] = useState("");
  const refresh = useCallback(async (): Promise<void> => {
    if (!businessId) return;
    const current = ++version.current;
    try {
      const next = await fetchBookings(businessId, center);
      if (current !== version.current) return;
      setBookings(next);
      setError("");
    } catch (cause) {
      if (current !== version.current) return;
      setBookings([]);
      setError(cause instanceof Error ? cause.message : errorText);
    }
    setLoadedBusinessId(key);
  }, [businessId, center, key, errorText]);
  useEffect(() => {
    const cancel = () => {
      version.current++;
    };
    const timer = setTimeout(() => void refresh(), 0);
    return () => {
      clearTimeout(timer);
      cancel();
    };
  }, [refresh]);
  useBookingUpdates(businessId, refresh);
  return {
    bookings: loadedBusinessId !== key ? [] : bookings,
    refresh,
    error,
    loading: !!businessId && loadedBusinessId !== key,
  };
}
