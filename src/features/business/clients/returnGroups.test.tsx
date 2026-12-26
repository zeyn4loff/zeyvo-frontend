import { it, expect } from "vitest";
import { returnGroups } from "./returnGroups";
const people = ["2026-01-01", "2026-03-02", "2026-03-03", ""].map((date, i) => ({
  id: String(i),
  phone: "+99450123456" + i,
  visits: date ? [{ date }] : [],
}));
it("splits 30 and 90 day visits without including missing visits", () => {
  expect([...returnGroups(people, [], "2026-04-01")]).toEqual([
    ["0", "inactive"],
    ["1", "due"],
  ]);
});
it("excludes a future visit even without a linked client id", () => {
  expect([
    ...returnGroups(
      people,
      [
        { phone: "050 123 45 60", date: "2026-04-03", status: "Təsdiqləndi" },
        { phone: "", clientId: "1", date: "2026-04-03", status: "Ləğv edildi" },
      ],
      "2026-04-01",
    ),
  ]).toEqual([["1", "due"]]);
});
