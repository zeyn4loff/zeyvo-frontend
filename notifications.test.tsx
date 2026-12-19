// @vitest-environment jsdom
import { afterEach, test, expect, vi } from "vitest";
import { act, render, screen, fireEvent, cleanup } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router";
import StaffInvitationInbox from "./src/features/business/staff/StaffInvitationInbox";
import { subscribeToBookings } from "./src/features/business/calendar/bookingRealtime";
import { useBookingUpdates } from "./src/features/business/calendar/useBookingUpdates";
import { showToast } from "./src/components/common/toast";
import {
  fetchBookingNotifications,
  readBookingNotification,
} from "./src/features/business/calendar/bookingNotificationApi";
import { selectActiveContext } from "./src/features/business/directory/activeContext";
const socket = vi.hoisted(() => ({
  subscribe: vi.fn(),
  disconnect: vi.fn(),
  events: new Map<string, (data: unknown) => void>(),
}));
vi.mock("pusher-js", () => ({
  default: class {
    connection = { bind: vi.fn() };
    subscribe(name: string) {
      socket.subscribe(name);
      return {
        bind: (event: string, listener: (data: unknown) => void) => socket.events.set(event, listener),
      };
    }
    unsubscribe() {}
    disconnect = socket.disconnect;
  },
}));
vi.mock("./src/features/business/directory/activeContext", () => ({
  resolveActiveContext: () => ({ businessId: "b", branchId: "one" }),
  selectActiveContext: vi.fn(async () => true),
}));
vi.mock("./src/features/business/calendar/bookingNotificationApi", () => ({
  fetchBookingNotifications: vi.fn(async () => []),
  readBookingNotification: vi.fn(),
}));
vi.mock("./src/features/business/staff/staffInvitationApi", () => ({
  fetchIncomingStaffInvitations: async () => [],
}));
vi.mock("./src/components/common/toast", () => ({ showToast: vi.fn() }));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  socket.events.clear();
});
function config(enabled: boolean) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      Response.json({
        data: { realtime: { enabled, key: "test", host: "localhost", scheme: "http", port: 8080 } },
      }),
    ),
  );
}
test("Echo constructs Pusher and subscribes to the private booking channel", async () => {
  config(true);
  const receive = vi.fn(),
    connected = vi.fn();
  const stop = await subscribeToBookings("b", connected, receive);
  expect(socket.subscribe).toHaveBeenCalledWith("private-business.b.bookings");
  socket.events.get("pusher:subscription_succeeded")?.({});
  expect(connected).toHaveBeenCalledWith(true);
  const event = { businessId: "b", bookingId: "id", action: "created" };
  socket.events.get("booking.changed")?.(event);
  expect(receive).toHaveBeenCalledWith(event);
  stop();
  expect(socket.disconnect).toHaveBeenCalled();
});
test("offline fallback updates a mounted calendar, alerts only for new records and opens the right branch", async () => {
  vi.useFakeTimers();
  config(false);
  const update = vi.fn();
  function Observer() {
    useBookingUpdates("b", update);
    const location = useLocation();
    return (
      <output>
        {location.pathname} {location.state?.bookingId}
      </output>
    );
  }
  const session = {
    email: "test@example.org",
    kind: "server" as const,
    id: "1",
    businessName: "Test",
    ownerName: "Demo",
  };
  const item = {
    id: "n",
    bookingId: "id",
    branchId: "two",
    kind: "booking" as const,
    read: false,
    message: "Demo client",
    title: "Booking",
    date: "2026-12-19",
  };
  vi.mocked(fetchBookingNotifications).mockResolvedValueOnce([]).mockResolvedValue([item]);
  await act(async () => {
    render(
      <MemoryRouter>
        <StaffInvitationInbox session={session} email={session.email} businessId="b" />
        <Observer />
      </MemoryRouter>,
    );
  });
  expect(showToast).not.toHaveBeenCalled();
  await act(async () => {
    await vi.advanceTimersByTimeAsync(30500);
  });
  expect(update).toHaveBeenCalledTimes(2);
  expect(showToast).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button"));
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: /Demo client/ }));
  });
  expect(selectActiveContext).toHaveBeenCalledWith(session, "b", "two");
  expect(readBookingNotification).toHaveBeenCalledWith("b", "n");
  expect(screen.getByRole("status").textContent).toMatch(/calendar id/);
});
