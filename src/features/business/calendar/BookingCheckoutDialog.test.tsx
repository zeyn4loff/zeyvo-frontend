// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen, fireEvent, waitFor } from "@testing-library/react";
import type { ComponentProps, ReactNode } from "react";
import BookingCheckoutDialog from "./BookingCheckoutDialog";
vi.mock("../components/BusinessFormDialog", () => ({
  default: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("@/features/locale/LocalizedText", () => ({ default: () => null }));
vi.mock("@/features/locale/customerText", () => ({ useCustomerText: () => (key: string) => key }));
vi.mock("../products/useProducts", () => ({
  useProducts: () => ({
    data: {
      warehouses: [{ id: "w", branchId: "b" }],
      products: [{ id: "p@w", warehouseId: "w", price: 10, quantity: 2, name: "Shampoo", kind: "retail" }],
    },
  }),
}));
afterEach(cleanup);
it.each([true, false])("charges only unpaid lines, existing payment %s", async (paid) => {
  const onConfirm = vi.fn().mockResolvedValue(null);
  const props = {
    session: {},
    booking: { branchId: "b", price: 35, paymentMethod: paid ? "cash" : undefined },
    accounts: [{ type: "cash", id: "cash" }],
    clients: [],
    onClose: () => {},
    onConfirm,
  } as unknown as ComponentProps<typeof BookingCheckoutDialog>;
  render(<BookingCheckoutDialog {...props} />);
  if (!paid) fireEvent.click(screen.getByText(/checkout.product/));
  fireEvent.click(screen.getByText(/Shampoo/));
  fireEvent.change(screen.getByLabelText(/checkout.discount/), { target: { value: "2" } });
  fireEvent.click(screen.getByText(/ui.confirmPayment/));
  await waitFor(() => expect(onConfirm).toHaveBeenCalledOnce());
  expect(onConfirm.mock.calls[0][2]).toMatchObject({
    cart: [{ productId: "p", quantity: 1 }],
    discount: 2,
    expectedTotal: paid ? 8 : 43,
  });
  expect(!!onConfirm.mock.calls[0][2].checkoutToken).toBe(paid);
});
it("completes a free correction without a payment account", async () => {
  const onConfirm = vi.fn().mockResolvedValue(null);
  const props = {
    session: {},
    booking: { branchId: "b", price: 0, correctionOf: "original" },
    accounts: [],
    clients: [],
    onClose: () => {},
    onConfirm,
  } as unknown as ComponentProps<typeof BookingCheckoutDialog>;
  render(<BookingCheckoutDialog {...props} />);
  fireEvent.click(screen.getByText("corr.done"));
  await waitFor(() => expect(onConfirm).toHaveBeenCalledOnce());
  expect(onConfirm.mock.calls[0][2]).toBeUndefined();
});
