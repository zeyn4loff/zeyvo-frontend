import { expect, it } from "vitest";
import { offersService } from "./bookingOptions";
import type { Service, Specialist } from "../marketplace/data";
const service = { id: 1, staffIds: ["a"] } as Service;
it("accepts an individual profile's own services even when the public profile hides staff IDs", () => {
  const individual = { services: [service] } as Specialist;
  expect(offersService(individual, service)).toBe(true);
  expect(offersService(individual, { ...service, id: 2 })).toBe(false);
});
it("keeps staff restrictions for salon appointments", () => {
  expect(offersService({ partnerStaffId: "b" } as Specialist, service)).toBe(false);
  expect(offersService({ partnerStaffId: "a" } as Specialist, service)).toBe(true);
});
