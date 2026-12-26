import type { Language } from "@/features/locale/language";
import type { BusinessSection } from "../dashboard/BusinessSidebarNav";
export type Guide = BusinessSection | "branch" | "reviews" | "pos" | "publish" | "online";
export type Step = Record<Language, string> & {
  target: string;
  action: "info" | "click" | "field" | "saved";
  placement: "auto" | "top" | "bottom";
  skip: boolean;
  pose: string;
};
export type Status =
  "active" | "paused" | "completed" | "later" | "skipped" | "disabled" | "enabled" | "seen";
export type Settings = {
  enabled: true;
  tipsByTask: Record<string, Record<Language, string> & { enabled: boolean }>;
  revision: number;
  name: string;
  phone: string;
  welcome: boolean;
  mobile: boolean;
  auto: boolean;
  tips: boolean;
  launcher: boolean;
  checklist: boolean;
  animation: boolean;
  individual: boolean;
  role: string;
  poses: Record<string, string>;
  tours: Partial<
    Record<
      Guide,
      {
        version: number;
        steps: Step[];
        auto: boolean;
        name: Record<Language, string>;
        priority: number;
        device: "all" | "mobile" | "desktop";
      }
    >
  >;
  checks: Record<string, boolean>;
  progress: Record<string, { step: number; state: Status }>;
};
export function moduleFor(id: Guide): Guide {
  if (id.split("_")[0] === "onlineprofile") return "online-profile";
  return id.split("_")[0] as Guide;
}
export function sectionFor(id: Guide, current: BusinessSection): BusinessSection {
  if (id === "online") return "services";
  if (id === "pos") return current;
  if (id === "branch" || id === "publish") return "business";
  if (id === "reviews") return "marketing";
  return id;
}
export function findTarget(id: Guide, step: Step, business?: string) {
  const q = (selector: string) => document.querySelector<HTMLElement>(selector);
  if (id === "online-profile")
    return (
      Array.from(document.querySelectorAll<HTMLElement>('[data-guide="online-profile.sections"]')).find(
        (el) => el.offsetWidth > 0,
      ) ?? null
    );
  if (id === "online" && step.target === "options") return q(".business-dialog [data-guide=tabs]");
  if (step.target === "form")
    return (
      q(
        ".business-dialog [role=heading],.pos-dialog [role=heading],[data-slot=dialog-content] [data-slot=dialog-title]",
      ) ?? q("[role=dialog] h2")
    );
  if (step.target === "content") return q("main header h1");
  if (step.target === "tabs" || step.target === "categories") return q(".partner-content [data-guide=tabs]");
  if (id === "branch" && step.target === "schedule") return q('[data-guide="branch.schedule"]');
  if (id === "branch" || id === "publish") {
    const card = Array.from(document.querySelectorAll<HTMLElement>("[data-guide-business]")).find(
      (c) => c.dataset.guideBusiness === business,
    );
    return (
      card?.querySelector<HTMLElement>(
        id === "publish" ? '[data-guide="business.publish"]' : '[data-guide="branch.edit"]',
      ) ??
      (id === "branch" ? card?.querySelector<HTMLElement>('[data-guide="branch.add"]') : null) ??
      null
    );
  }
  return q('[data-guide="' + id + "." + step.target + '"]');
}
export function resumeIndex(steps: Step[], index: number) {
  if (!steps[index]) return 0;
  if (
    (index > 0 && ["field", "saved"].includes(steps[index].action)) ||
    steps[index].target === "form" ||
    ["duration", "price", "options", "schedule"].includes(steps[index].target)
  )
    return 0;
  return index;
}
