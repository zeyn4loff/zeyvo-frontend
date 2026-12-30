// @vitest-environment jsdom
import { cleanup, render, screen, fireEvent, waitFor } from "@testing-library/react";
import { afterEach, it, expect, vi } from "vitest";
import Picker, { type Terms } from "./CorrectionPicker";
vi.mock("./locale/customerText", () => ({ useCustomerText: () => (key: string) => key }));
afterEach(cleanup);
const terms: Terms = {
  from: "2090-01-01",
  until: "2090-01-31",
  remaining: 1,
  duration: 15,
  price: 0,
  state: "available",
  online: true,
  canExtend: true,
};
it("discards the previous time when changing specialist", async () => {
  const request = vi.fn(async (_date: string, _time?: string, id = "a") => ({
    slots: [id === "a" ? "10:00" : "11:00"],
    staff: [
      { id: "a", name: "A" },
      { id: "b", name: "B" },
    ],
    selected: id,
  }));
  render(<Picker terms={terms} request={request} refresh={async () => {}} />);
  fireEvent.click(screen.getByText("corr.choose"));
  fireEvent.click(await screen.findByText("10:00"));
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "b" } });
  expect(screen.queryByText(/corr.confirm/)).toBeNull();
  fireEvent.click(await screen.findByText("11:00"));
  fireEvent.click(screen.getByText(/corr.confirm/));
  await screen.findByText("corr.saved");
  expect(request).toHaveBeenLastCalledWith(terms.from, "11:00", "b");
});
it("requires a later date and a reason for a manager extension", async () => {
  const extend = vi.fn().mockResolvedValue(null);
  render(
    <Picker
      partner
      terms={{ ...terms, state: "expired" }}
      request={vi.fn()}
      extend={extend}
      refresh={async () => {}}
    />,
  );
  fireEvent.click(screen.getByText("corr.extend"));
  fireEvent.change(screen.getByLabelText("corr.until"), { target: { value: "2090-02-01" } });
  expect(screen.getByText("corr.confirm").hasAttribute("disabled")).toBe(true);
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "Reason" } });
  fireEvent.click(screen.getByText("corr.confirm"));
  await waitFor(() => expect(extend).toHaveBeenCalledWith("2090-02-01", "Reason"));
});
