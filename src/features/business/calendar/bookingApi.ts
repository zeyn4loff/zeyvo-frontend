import type { PaymentMethod } from "../pos/pos";
import type { PosSale } from "../pos/pos";
import { businessPath, partnerDelete, partnerGet, partnerPatch, partnerPost } from "../api/client";
import type { Booking, BookingStatus } from "./bookings";

const path = (businessId: string) => businessPath(businessId, "bookings");

export async function fetchBookings(businessId: string, center?: string): Promise<Booking[]> {
  return (
    await partnerGet<{ bookings: Booking[] }>(
      path(businessId) + (center ? "?center=" + encodeURIComponent(center) : ""),
    )
  ).bookings;
}

export async function saveBookingRecord(
  businessId: string,
  booking: Booking,
  exists: boolean,
  waitId?: string,
): Promise<Booking> {
  const body = { ...booking, waitId, branchId: booking.branchId, serviceId: booking.serviceId };
  const response = exists
    ? await partnerPatch<{ booking: Booking }>(`${path(businessId)}/${booking.id}`, body)
    : await partnerPost<{ booking: Booking }>(path(businessId), body);
  return response.booking;
}

export async function setBookingStatusRecord(
  businessId: string,
  id: string,
  status: BookingStatus,
): Promise<Booking> {
  return (await partnerPatch<{ booking: Booking }>(`${path(businessId)}/${id}/status`, { status })).booking;
}

export type CheckoutCart = import("../pos/splitFields").SplitFields & {
  warehouseId?: string;
  cart?: { productId: string; quantity: number }[];
  expectedTotal: number;
  serviceMethod?: PaymentMethod;
  serviceAccount?: string;
  checkoutToken?: string;
  discount?: number;
};
export async function checkoutBookingRecord(
  businessId: string,
  id: string,
  paymentMethod: string,
  paymentAccountId: string,
  purchase?: CheckoutCart,
) {
  return partnerPost<{ booking: Booking; sale: PosSale | null }>(`${path(businessId)}/${id}/checkout`, {
    paymentMethod,
    paymentAccountId: paymentAccountId || null,
    ...purchase,
  });
}

export async function deleteBookingRecord(businessId: string, id: string): Promise<void> {
  await partnerDelete(`${path(businessId)}/${id}`);
}
export function partnerCorrection(
  business: string,
  id: string,
  date: string,
  time?: string,
  staffId?: string,
  moveId?: string,
) {
  return partnerPost<import("../../CorrectionPicker").Options>(path(business) + "/" + id + "/correction", {
    date,
    time,
    staffId,
    moveId,
  });
}
export function extendCorrection(business: string, id: string, until: string, reason: string) {
  return partnerPost(path(business) + "/" + id + "/correction/extend", { until, reason });
}
