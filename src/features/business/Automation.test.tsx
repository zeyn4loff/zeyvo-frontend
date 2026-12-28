// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, within, screen, fireEvent, render, waitFor } from "@testing-library/react";
import { Automation, Consent, Retention } from "./Automation";
import { partnerPost } from "./api/client";
const lang = vi.hoisted(() => ({ language: "az" }));
vi.mock("@/features/locale/language", () => ({ useLanguage: () => lang }));
vi.mock("./api/client", () => ({
  businessPath: () => "/automation",
  partnerGet: async (url: string) =>
    url.includes("?")
      ? { allowed: false }
      : {
          settings: null,
          failed: 0,
          days: {},
          services: [{ id: "s", name: "Manikür" }],
          defaults: { az: {}, tr: {}, en: {}, ru: {} },
        },
  partnerPost: vi.fn(async () => ({ allowed: true })),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
it.each([
  ["ru", "Повторный визит"],
  ["az", "Təkrar ziyarət"],
  ["tr", "Tekrar ziyaret"],
  ["en", "Return visit"],
])("service interval and consent %s", async (language, label) => {
  lang.language = language;
  render(
    <>
      <Automation id="one" marketing />
      <Consent id="one" client="test" />
      <Retention stats={{ sent: 1, delivered: 1, read: 1, booked: 1, paid: 1, revenue: 30 }} />
    </>,
  );
  const toggle = await screen.findByRole("switch", { name: label });
  fireEvent.click(toggle);
  fireEvent.click(screen.getByText(label));
  fireEvent.change(screen.getByLabelText("Manikür"), { target: { value: "21" } });
  const clientLabel = { az: "Müştəri", ru: "Клиент", tr: "Müşteri", en: "Client" }[language];
  const editor = within(screen.getByText(label).closest("details")!);
  fireEvent.click(editor.getByRole("button", { name: clientLabel }));
  expect(screen.getByText("Aysel")).toBeTruthy();
  const buttons = screen.getAllByRole("button");
  fireEvent.click(buttons[buttons.length - 1]);
  await waitFor(() =>
    expect(partnerPost).toHaveBeenCalledWith(
      "/automation",
      expect.objectContaining({
        language,
        enabled: { return: true },
        days: { s: 21 },
        templates: { return: expect.stringContaining("{client_name}") },
      }),
    ),
  );
  fireEvent.click(screen.getByRole("checkbox"));
  await waitFor(() =>
    expect(partnerPost).toHaveBeenCalledWith("/automation", { clientId: "test", allowed: true }),
  );
});
