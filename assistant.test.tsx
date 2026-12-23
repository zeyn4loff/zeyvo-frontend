// @vitest-environment jsdom
import { beforeEach, afterEach, test, expect, vi } from "vitest";
import { render, screen, waitFor, fireEvent, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import Assistant from "./src/features/business/assistant/PartnerAssistant";
import { partnerGet, partnerPost } from "./src/features/business/api/client";
import { translateGuide } from "./src/features/business/assistant/copy";
vi.mock("./src/features/business/api/client", () => ({
  partnerGet: vi.fn(),
  partnerPost: vi.fn(async () => ({ enabled: true })),
}));
vi.mock("./src/features/locale/language", () => ({ useLanguage: () => ({ language: "ru" }) }));
const step = {
  target: "create",
  pose: "point",
  action: "click",
  skip: true,
  placement: "auto",
  ru: "Нажмите кнопку",
};
const data = {
  enabled: true,
  name: "Zeyvi",
  launcher: true,
  checks: {},
  progress: {},
  poses: {},
  mobile: true,
  auto: true,
  tours: {
    services: {
      version: 1,
      auto: true,
      steps: [step, { ...step, target: "save", action: "saved", ru: "Сохраните" }],
    },
  },
};
beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  HTMLElement.prototype.scrollIntoView = vi.fn();
  vi.spyOn(HTMLElement.prototype, "getClientRects").mockReturnValue([
    { width: 30, height: 40 },
  ] as unknown as DOMRectList);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllMocks();
  sessionStorage.clear();
});
function show() {
  render(
    <MemoryRouter>
      <Assistant user="1" section="services" business="abc" menu={vi.fn()} />
      <button data-guide="services.create">Добавить</button>
      <button data-guide="services.save">OK</button>
    </MemoryRouter>,
  );
}
test.each([{ enabled: false }, { ...data, mobile: false }])("switch hides assistant", async (settings) => {
  vi.mocked(partnerGet).mockResolvedValue(settings);
  show();
  await waitFor(() => expect(partnerGet).toHaveBeenCalled());
  expect(screen.queryByTitle("Помощь")).toBeNull();
});
test("click and successful save advance independently", async () => {
  vi.mocked(partnerGet).mockResolvedValue(data);
  show();
  await screen.findByText("Нажмите кнопку", {}, { timeout: 2500 });
  fireEvent.click(screen.getByText("Добавить"));
  await screen.findByText("Сохраните");
  fireEvent.click(screen.getByText("OK"));
  expect(screen.getByText("Сохраните")).toBeTruthy();
  fireEvent(window, new Event("zeyvi:service-saved"));
  await waitFor(() =>
    expect(partnerPost).toHaveBeenCalledWith(
      "assistant?business=abc",
      expect.objectContaining({ tour: "services", step: 1, state: "completed" }),
    ),
  );
});
test("dismissal disables automatic guides while manual help remains available", async () => {
  vi.mocked(partnerGet).mockResolvedValue({ ...data, welcome: true });
  show();
  fireEvent.click(await screen.findByText("Больше не показывать", {}, { timeout: 2500 }));
  await waitFor(() =>
    expect(partnerPost).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ tour: "preferences", state: "disabled" }),
    ),
  );
  expect(screen.getByTitle("Помощь")).toBeTruthy();
});
test("all languages provide local controls", () =>
  expect((["az", "ru", "tr", "en"] as const).map((l) => translateGuide(l)("next"))).toEqual([
    "İrəli",
    "Далее",
    "İleri",
    "Next",
  ]));
