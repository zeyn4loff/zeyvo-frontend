import { useState } from "react";
import { useCustomerText } from "../../locale/customerText";
import type { CorrectionRule } from "./services";
const defaults: CorrectionRule = {
  staffId: "all",
  enabled: false,
  price: 0,
  duration: 30,
  start: 7,
  end: 14,
  limit: 1,
  online: true,
  notify: false,
  restore: true,
  commission: true,
};
const field = "min-h-11 w-full min-w-0 rounded-2xl border border-slate-200 bg-slate-50 px-3 text-base";
export default function CorrectionSettings({
  rules,
  staff,
  onChange,
}: {
  rules: CorrectionRule[];
  staff: { id: string; name: string }[];
  onChange: (next: CorrectionRule[]) => void;
}) {
  const t = useCustomerText();
  const [previewDate] = useState(Date.now);
  const [selected, set] = useState(
    () => new URLSearchParams(location.search).get("correctionStaff") || "all",
  );
  const id = staff.some((x) => x.id === selected) ? selected : "all";
  const base = rules.find((x) => x.staffId === "all") ?? defaults;
  const custom = rules.find((x) => x.staffId === id);
  const r = custom ?? base;
  const inherit = id !== "all" && !custom;
  function update(change: Partial<CorrectionRule> | null) {
    const rest = rules.filter((x) => x.staffId !== id);
    onChange(change ? [...rest, { ...r, ...change, staffId: id }] : rest);
  }
  function toggle(k: "inherit" | "enabled" | "online" | "restore" | "alternate" | "notify" | "commission") {
    const checked = k === "inherit" ? inherit : r[k];
    return (
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        className="flex w-full min-h-11 items-center justify-between gap-3 text-left text-sm font-semibold"
        onClick={() => (k === "inherit" ? update(inherit ? {} : null) : update({ [k]: !checked }))}
      >
        <span>{t("corr." + k)}</span>
        <span className={"w-11 shrink-0 rounded-full p-1 " + (checked ? "bg-brand-primary" : "bg-slate-200")}>
          <span
            className={
              "block size-4 rounded-full bg-white shadow transition-transform " +
              (checked ? "translate-x-5" : "")
            }
          />
        </span>
      </button>
    );
  }
  return (
    <section className="min-w-0 space-y-2 rounded-2xl border border-slate-200 p-3 sm:p-4">
      <h3 className="font-bold">{t("corr.title")}</h3>
      <p className="text-xs text-slate-500">{t("corr.hint")}</p>
      {staff.length > 0 && (
        <select aria-label={t("corr.all")} className={field} value={id} onChange={(e) => set(e.target.value)}>
          <option value="all">{t("corr.all")}</option>
          {staff.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
      )}
      {id !== "all" && toggle("inherit")}
      <fieldset disabled={inherit} className="min-w-0 disabled:opacity-60">
        {toggle("enabled")}
        {r.enabled && (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {(["price", "duration", "start", "end", "limit"] as const).map((k) => (
                <label className="min-w-0 text-xs font-semibold" key={k}>
                  {t("corr." + k)}
                  <input
                    className={field}
                    type="number"
                    required
                    min={k === "price" ? 0 : k === "duration" ? 5 : k === "end" ? r.start : 1}
                    max={k === "price" ? 100000 : k === "duration" ? 600 : k === "limit" ? 10 : 365}
                    step={k === "price" ? 0.01 : 1}
                    value={Number.isNaN(r[k]) ? "" : r[k]}
                    onChange={(e) => update({ [k]: e.target.valueAsNumber })}
                  />
                </label>
              ))}
            </div>
            <div className="mt-3 rounded-xl bg-lime-50 p-3 text-sm font-bold">
              {r.start}–{r.end} {t("corr.days")} · {r.duration} {t("corr.min")} ·{" "}
              {r.price ? r.price + " ₼" : t("corr.free")}
            </div>
            {staff.length > 1 && toggle("alternate")}
            {r.alternate && <p className="text-xs text-slate-500">{t("corr.fixed")}</p>}
            {toggle("online")}
            {r.online && toggle("notify")}
            {r.online && r.notify && (
              <div className="space-y-2 rounded-xl bg-slate-50 p-3 text-xs">
                <p className="text-slate-600">{t("corr.wa")}</p>
                <label className="block">
                  {t("corr.day")} · 11:00
                  <input
                    type="number"
                    min={r.start}
                    max={r.end}
                    value={r.notifyDay ?? r.start}
                    className={field}
                    onChange={(e) => update({ notifyDay: e.target.valueAsNumber || null })}
                  />
                </label>
                <label className="block">
                  {t("corr.template")}
                  <textarea
                    className={field + " py-2"}
                    rows={4}
                    maxLength={800}
                    value={r.template ?? ""}
                    placeholder={t("corr.default")}
                    onChange={(e) => update({ template: e.target.value })}
                  />
                </label>
                <div className="flex flex-wrap gap-1">
                  {["{client_name}", "{business_name}", "{service_name}", "{until}", "{link}"].map((tag) => (
                    <button
                      type="button"
                      key={tag}
                      className="min-h-11 rounded-xl bg-white px-2 font-semibold"
                      onClick={() =>
                        update({ template: ((r.template || "") + " " + tag).trim().slice(0, 800) })
                      }
                    >
                      {tag}
                    </button>
                  ))}
                </div>
                <strong>{t("corr.preview")}</strong>
                <p className="whitespace-pre-wrap rounded-xl bg-lime-50 p-3 text-sm [overflow-wrap:anywhere]">
                  {(r.template?.trim() || t("corr.default"))
                    .replaceAll("{business_name}", "Zeyvo")
                    .replaceAll("{client_name}", "Leyla")
                    .replaceAll("{service_name}", t("booking.service"))
                    .replaceAll(
                      "{until}",
                      new Date(previewDate + r.end * 86400000).toLocaleDateString("ru-RU"),
                    )
                    .replaceAll("{link}", "zeyvo.app/?corrections=1")}
                  {r.template?.trim() && !r.template.includes("{link}") ? " zeyvo.app/?corrections=1" : ""}
                </p>
              </div>
            )}
            {toggle("restore")}
            {r.price > 0 && toggle("commission")}
          </>
        )}
      </fieldset>
    </section>
  );
}
