import type { Booking } from "../calendar/bookings";
import { phoneDigits } from "./clients";
type Person = { id: string; phone: string; visits: { date: string }[] };
type Appointment = Pick<Booking, "date" | "clientId" | "phone" | "status">;
export function returnGroups(clients: Person[], bookings: Appointment[], today: string) {
  const ids = new Set<string>(),
    phones = new Set<string>();
  const normalized = (phone: string) => phoneDigits(phone).replace(/^0(?=\d{9}$)/, "");
  for (const b of bookings) {
    if (b.date < today || ["Gəlmədi", "Ləğv edildi", "Tamamlandı"].includes(b.status)) continue;
    if (b.clientId) ids.add(b.clientId);
    const p = normalized(b.phone || "");
    if (p.length === 9) phones.add(p);
  }
  const groups = new Map<string, "due" | "inactive">();
  for (const c of clients) {
    if (ids.has(c.id) || phones.has(normalized(c.phone))) continue;
    const last = c.visits.reduce((d, v) => (v.date > d ? v.date : d), "");
    const days = (Date.parse(today) - Date.parse(last.slice(0, 10))) / 86400000;
    if (days >= 30) groups.set(c.id, days >= 90 ? "inactive" : "due");
  }
  return groups;
}
