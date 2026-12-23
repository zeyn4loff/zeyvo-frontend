import type { ReactNode } from "react";
import { businessTabClass } from "./businessTabStyles";
import { useCustomerText } from "@/features/locale/customerText";

export function BusinessTabNav({
  label,
  children,
  centered = true,
}: {
  label: string;
  children: ReactNode;
  centered?: boolean;
}) {
  const t = useCustomerText();
  return (
    <nav data-guide="tabs" aria-label={t(label)} className="min-w-0 pb-2 sm:overflow-x-auto">
      <BusinessTabRail centered={centered}>{children}</BusinessTabRail>
    </nav>
  );
}

export function BusinessTabRail({ children, centered = false }: { children: ReactNode; centered?: boolean }) {
  return (
    <div
      className={`business-tabs flex w-max gap-1 rounded-2xl bg-slate-100 p-1 ${centered ? "mx-auto" : ""}`}
    >
      {children}
    </div>
  );
}

export function BusinessTabButton({
  guide,
  active,
  children,
  count,
  onClick,
}: {
  guide?: string;
  active: boolean;
  children: ReactNode;
  count?: number;
  onClick: () => void;
}) {
  const t = useCustomerText();
  return (
    <button
      type="button"
      onClick={onClick}
      data-guide={guide}
      aria-current={active ? "page" : undefined}
      className={businessTabClass(active)}
    >
      {typeof children === "string" ? t(children) : children}
      {count !== undefined && (
        <span
          className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none text-slate-700 ${active ? "bg-slate-100" : "bg-slate-200"}`}
        >
          {count}
        </span>
      )}
    </button>
  );
}

export function FormSections<T extends string>({
  label,
  items,
  value,
  onChange,
  centered = false,
}: {
  label: string;
  items: readonly { id: T; label: string; count?: number; hideOnWide?: boolean }[];
  value: T;
  onChange: (id: T) => void;
  centered?: boolean;
}) {
  const t = useCustomerText();
  return (
    <nav data-guide="tabs" aria-label={t(label)} className="min-w-0 shrink-0 overflow-x-auto pb-1">
      <select
        aria-label={t(label)}
        className="block w-full min-h-11 rounded-xl bg-slate-100 px-3 text-sm font-semibold sm:hidden"
        value={value}
        onChange={(event) => {
          const item = items.find((i) => i.id === event.target.value);
          if (item) onChange(item.id);
        }}
      >
        {items.map((item) => (
          <option key={item.id} value={item.id}>
            {t(item.label)}
            {item.count !== undefined ? " (" + item.count + ")" : ""}
          </option>
        ))}
      </select>
      <div className="hidden sm:block">
        <BusinessTabRail centered={centered}>
          {items.map((item) => (
            <span key={item.id} className={item.hideOnWide ? "contents min-[900px]:hidden" : "contents"}>
              <BusinessTabButton
                active={value === item.id}
                count={item.count}
                onClick={() => onChange(item.id)}
              >
                {item.label}
              </BusinessTabButton>
            </span>
          ))}
        </BusinessTabRail>
      </div>
    </nav>
  );
}
