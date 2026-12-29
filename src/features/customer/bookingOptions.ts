import type { Service, Specialist } from "../marketplace/data";

export function offersService(master: Specialist, service?: Service) {
  if (!service) return true;
  if (!master.partnerStaffId && master.services)
    return master.services.some((item) => item.id === service.id);
  if (service.staffIds)
    return (
      !service.staffIds.length ||
      (!!master.partnerStaffId && service.staffIds.includes(master.partnerStaffId))
    );
  return !master.services?.length || master.services.some((item) => item.id === service.id);
}

export function bookingDates(now: number, zone = "Asia/Baku", maxDays = 30) {
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: zone }).format(now);
  const start = Date.parse(today + "T00:00:00Z");
  return Array.from({ length: Math.min(365, maxDays) + 1 }, (_, offset) => {
    const value = new Date(start + offset * 86400000).toISOString().slice(0, 10);
    return { value, label: value.slice(8) + "." + value.slice(5, 7) };
  });
}
