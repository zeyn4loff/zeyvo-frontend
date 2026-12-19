// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { bookingDates, offersService } from "./src/features/customer/bookingOptions";
import { BookingServiceStep, BookingMasterStep } from "./src/features/customer/BookingSteps";
import { presetDates } from "./src/features/business/reports/period";
import { saleTotals } from "./src/features/business/pos/pos";
import { useCustomerAuth } from "./src/features/customer/useCustomerAuth";
import { requestCustomerCode, verifyCustomerCode } from "./src/features/customer/customerAuthApi";
import { createServerOnlineBooking, SlotUnavailable } from "./src/features/customer/onlineBookingApi";
import { useLanguage } from "./src/features/locale/language";
import { useCustomerText } from "./src/features/locale/customerText";
vi.mock("@/components/common/toast", () => ({ showToast: vi.fn() }));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
const salonService = { id: 1, name: "Manikür", price: 20, duration: "30 dəq", staffIds: ["staff-1"] };
const master = {
  title: "Stylist",
  topCategory: "Beauty",
  salonName: "Studio",
  rating: 5,
  id: 2,
  name: "Aysel",
  partnerStaffId: "staff-2",
  services: [],
  photo: "/avatar.png",
};
test("same names select distinct services", () => {
  const onSelect = vi.fn();
  render(
    <BookingServiceStep
      services={[salonService, { ...salonService, id: 2, price: 40 }]}
      selected={1}
      onSelect={onSelect}
    />,
  );
  fireEvent.click(screen.getAllByRole("radio")[1]);
  expect(onSelect).toHaveBeenCalledWith(2);
});
test("an unassigned master cannot provide a restricted service", () => {
  expect(offersService(master, salonService)).toBe(false);
  expect(offersService(master, { ...salonService, staffIds: [] })).toBe(true);
});
test("staff photo falls back to initial", () => {
  const view = render(<BookingMasterStep specialists={[master]} selected={null} onSelect={vi.fn()} />);
  const image = view.container.querySelector("img")!;
  expect(image.getAttribute("src")).toBe("/avatar.png");
  fireEvent.error(image);
  expect(image.hidden).toBe(true);
  expect(screen.getByText("A")).toBeTruthy();
});
test("booking horizon follows branch midnight and includes the last day", () => {
  const dates = bookingDates(Date.parse("2026-12-31T21:00:00Z"), "Asia/Baku", 45);
  expect(dates[0].value).toBe("2027-01-01");
  expect(dates).toHaveLength(46);
  expect(dates.at(-1)?.value).toBe("2027-02-15");
});
test("reports use Baku midnight across year boundaries", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-31T21:00:00Z"));
  expect(presetDates("ui.yesterday")).toEqual({ from: "2026-12-31", to: "2026-12-31" });
  expect(presetDates("ui.last7Days").from).toBe("2026-12-26");
});
test("POS rounds discounts to hundredths", () => {
  expect(saleTotals(19.99, "percent", 15)).toEqual({ discount: 3, total: 16.99 });
});
const ok = (data: unknown) => Response.json({ success: true, data });
test("booking OTP rotates CSRF and time conflict is recoverable", async () => {
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(ok({ token: "first" }))
    .mockResolvedValueOnce(ok({ channel: "whatsapp", retry_after: 30 }))
    .mockResolvedValueOnce(ok({ account: { id: 1 }, token: "next" }))
    .mockResolvedValueOnce(
      Response.json({ error: { details: { fields: { time: ["busy"] } } } }, { status: 422 }),
    );
  vi.stubGlobal("fetch", fetchMock);
  const phone = "+994501234567";
  await requestCustomerCode(phone, "booking", "Aysel");
  expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({ phone, intent: "booking", name: "Aysel" });
  await verifyCustomerCode(phone, "booking", "123456");
  await expect(createServerOnlineBooking("business", {})).rejects.toBeInstanceOf(SlotUnavailable);
  expect(fetchMock.mock.calls[3][1].headers["X-CSRF-TOKEN"]).toBe("next");
});
test("failed logout retains user and allows retry", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(ok({ account: null }))
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(ok({ token: "fresh" }))
      .mockResolvedValueOnce(ok({})),
  );
  const { result } = renderHook(() => useCustomerAuth());
  await act(async () => {
    result.current.setUser({ name: "Aysel", phone: "", email: "", city: "Bakı" });
  });
  await act(async () => {
    expect(await result.current.signOut()).toBe(false);
  });
  expect(result.current.user?.name).toBe("Aysel");
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ok({ token: "fresh" })),
  );
  await act(async () => {
    expect(await result.current.signOut()).toBe(true);
  });
  expect(result.current.user).toBeNull();
});

test("booking translations follow language changes and support legacy keys", async () => {
  const { result } = renderHook(() => ({ ...useLanguage(), text: useCustomerText() }));
  for (const [language, label] of [
    ["ru", "Выберите мастера"],
    ["tr", "Uzman seçin"],
    ["en", "Choose a specialist"],
    ["az", "Ustanı seçin"],
  ] as const) {
    await act(async () => {
      await result.current.setLanguage(language);
    });
    expect(result.current.text("booking.selectStaff")).toBe(label);
    expect(result.current.text("Ustanı seçin")).toBe(label);
  }
});
