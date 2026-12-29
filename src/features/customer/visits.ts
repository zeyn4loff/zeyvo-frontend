import type { Booking } from "./CustomerContext";
export const visitTime = (b: Booking) =>
  Date.parse(b.startsAt || b.date + "T" + b.time.slice(0, 5) + ":00+04:00");
export function groupVisit(b: Booking, now: number) {
  if (b.status === "Ləğv edildi") return "cancelled";
  return b.status !== "Tamamlandı" && visitTime(b) > now ? "upcoming" : "history";
}
