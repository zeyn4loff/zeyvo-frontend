import { expect, it } from "vitest";
import { groupVisit } from "./visits";
import type { Booking } from "./CustomerContext";
it("moves confirmed visits into history at branch start time", () => {
  const b = { date: "2026-01-10", time: "10:00", status: "Təsdiqləndi" } as Booking;
  const now = Date.parse("2026-01-10T06:00:00Z");
  expect(groupVisit(b, now - 1)).toBe("upcoming");
  expect(groupVisit(b, now)).toBe("history");
  expect(groupVisit({ ...b, startsAt: "2026-01-10T10:00:00+03:00" }, now)).toBe("upcoming");
  expect(groupVisit({ ...b, status: "Ləğv edildi" }, now)).toBe("cancelled");
  expect(groupVisit({ ...b, status: "Tamamlandı" }, now - 1)).toBe("history");
});
