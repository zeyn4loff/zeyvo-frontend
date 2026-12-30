import { useState } from "react";
import { useCustomerText } from "../../locale/customerText";
import CorrectionPicker from "../../CorrectionPicker";
import { extendCorrection, partnerCorrection } from "./bookingApi";
import type { Booking } from "./bookings";
export default function Corrections({
  business,
  items,
  master,
  edit,
  refresh,
}: {
  business: string;
  items: Booking[];
  master: string;
  edit: (b: Booking) => void;
  refresh: () => Promise<unknown>;
}) {
  const t = useCustomerText();
  const [q, set] = useState(""),
    [state, filter] = useState("filter"),
    [day, date] = useState("");
  const children = new Map<string, Booking[]>();
  for (const item of items)
    if (item.correctionOf) {
      const group = children.get(item.correctionOf) ?? [];
      group.push(item);
      children.set(item.correctionOf, group);
    }
  const matches = (b: Booking, key: string) =>
    key === "completed" || key === "cancelled"
      ? (children.get(b.id) ?? []).some(
          (c) => c.status === (key === "completed" ? "Tamamlandı" : "Ləğv edildi"),
        )
      : key === "filter" || b.correction?.state === key;
  const list = items
    .filter(
      (b) =>
        b.correction &&
        b.correction.state !== "pending" &&
        (master === "all" ||
          (b.staffId ?? b.masterName) === master ||
          children.get(b.id)?.some((c) => c.staffId === master)) &&
        matches(b, state) &&
        (!day || (b.correction.from <= day && b.correction.until >= day)) &&
        [
          b.clientName,
          b.phone,
          b.masterName,
          b.service,
          ...(children.get(b.id) ?? []).map((c) => c.masterName),
        ]
          .join(" ")
          .toLowerCase()
          .includes(q.trim().toLowerCase()),
    )
    .sort(
      (a, b) =>
        Number(b.correction?.state === "available") - Number(a.correction?.state === "available") ||
        a.correction!.until.localeCompare(b.correction!.until),
    );
  const cls = "min-h-11 min-w-0 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-base";
  return (
    <section className="min-w-0 space-y-3 rounded-2xl border border-slate-200 p-3 sm:p-5">
      <h2 className="font-bold">
        {t("corr.list")} · {list.length}
      </h2>
      <div className="grid gap-2 sm:grid-cols-3">
        <input
          type="search"
          className={cls}
          value={q}
          onChange={(e) => set(e.target.value)}
          placeholder={t("corr.search")}
          aria-label={t("corr.search")}
        />
        <select
          className={cls}
          value={state}
          onChange={(e) => filter(e.target.value)}
          aria-label={t("corr.list")}
        >
          {["filter", "available", "scheduled", "used", "completed", "cancelled", "expired"].map((x) => (
            <option key={x} value={x}>
              {t("corr." + x)}
            </option>
          ))}
        </select>
        <input
          type="date"
          className={cls}
          value={day}
          onChange={(e) => date(e.target.value)}
          aria-label={t("corr.date")}
        />
      </div>
      {!list.length && <p>{t("corr.none")}</p>}
      <div className="grid gap-3 lg:grid-cols-2">
        {list.map((b) => (
          <article
            key={b.id}
            className="min-w-0 space-y-2 rounded-2xl border border-slate-200 p-3 [overflow-wrap:anywhere]"
          >
            <button className="min-h-11 text-left text-sm" onClick={() => edit(b)}>
              <strong>
                {b.clientName} · {b.service}
              </strong>
              <br />
              {b.masterName} · {b.date}
            </button>
            <CorrectionPicker
              key={b.correction!.state + b.correction!.until + b.correction!.remaining}
              terms={b.correction!}
              partner
              extend={(until, reason) => extendCorrection(business, b.id, until, reason)}
              request={(date, time, staffId) =>
                partnerCorrection(business, b.id, date, time, staffId, b.correction?.appointment ?? undefined)
              }
              refresh={refresh}
            />
            {(children.get(b.id) ?? []).map((x) => (
              <button
                key={x.id}
                className="block min-h-11 w-full rounded-xl bg-violet-50 p-2 text-left text-sm font-semibold"
                onClick={() => edit(x)}
              >
                {x.masterName} · {x.date} · {x.time} · {t(x.status)} ↗
              </button>
            ))}
          </article>
        ))}
      </div>
    </section>
  );
}
