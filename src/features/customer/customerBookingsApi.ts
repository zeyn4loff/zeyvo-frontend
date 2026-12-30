import { currentLanguage, translate } from "@/features/locale/language";
import type { Booking } from "./CustomerContext";
import { customerCsrfToken } from "./customerAuthApi";

interface ServerBooking {
  correction?: import("../CorrectionPicker").Terms | null;
  correctionOf?: string | null;
  startsAt?: string;
  updatedAt?: string;
  reviewed?: boolean;
  canChange?: boolean;
  id: string;
  businessId: string;
  branchId: string;
  serviceId: string;
  staffId?: string;
  businessName: string;
  branchName?: string;
  service: string;
  masterName?: string;
  date: string;
  time: string;
  status: string;
  createdAt: string;
}

async function request<T>(path: string, method: "GET" | "POST" = "GET", body?: object): Promise<T> {
  const response = await fetch(`/api/v1/customer/bookings${path}`, {
    method,
    body: body ? JSON.stringify(body) : undefined,
    credentials: "include",
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      Accept: "application/json",
      "Accept-Language": currentLanguage(),
      ...(method === "POST" ? { "X-CSRF-TOKEN": await customerCsrfToken() } : {}),
    },
  });
  const payload = (await response.json().catch(() => ({}))) as {
    success?: boolean;
    data?: T;
    error?: { message?: string };
  };
  if (!response.ok || !payload.success)
    throw new Error(payload.error?.message || translate(currentLanguage(), "requestFailed"));
  return payload.data as T;
}

export async function fetchCustomerBookings(): Promise<Booking[]> {
  const { bookings } = await request<{ bookings: ServerBooking[] }>("");
  return bookings.map((item) => ({
    id: item.id,
    correction: item.correction,
    correctionOf: item.correctionOf,
    startsAt: item.startsAt,
    updatedAt: item.updatedAt,
    reviewed: item.reviewed,
    canChange: item.canChange,
    salonId: 0,
    salonName: item.businessName,
    branchName: item.branchName,
    branchId: item.branchId,
    businessId: item.businessId,
    staffId: item.staffId,
    partnerServiceId: item.serviceId,
    service: item.service,
    masterName: item.masterName,
    date: item.date,
    time: item.time,
    status:
      item.status === "Gəldi" || item.status === "Xidmət göstərilir"
        ? "Təsdiqləndi"
        : item.status === "Gəlmədi"
          ? "Ləğv edildi"
          : (item.status as Booking["status"]),
    createdAt: item.createdAt,
  }));
}

export async function cancelCustomerBooking(id: string): Promise<void> {
  await request(`/${encodeURIComponent(id)}/cancel`, "POST");
}
export async function rescheduleCustomerBooking(id: string, date: string, time: string, original: string) {
  await request("/" + encodeURIComponent(id) + "/reschedule", "POST", { date, time, original });
}
export function customerCorrection(id: string, date: string, time?: string, staffId?: string) {
  return request<import("../CorrectionPicker").Options>(
    "/" + encodeURIComponent(id) + "/correction",
    "POST",
    { date, time, staffId },
  );
}
