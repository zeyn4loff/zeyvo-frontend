import { Retention, type Stats } from "../Automation";
import { useBookingUpdates } from "../calendar/useBookingUpdates";
import { presets, presetDates, type Preset } from "./period";
import { useEffect, useState } from "react";
import { CalendarCheck, CalendarDays, Package, Scissors } from "lucide-react";
import { useCustomerText } from "@/features/locale/customerText";
import { useLanguage } from "@/features/locale/language";
import { businessPath, partnerGet } from "../api/client";
import type { BusinessSession } from "../auth/businessSession";
import BusinessDatePicker from "../components/BusinessDatePicker";
import { businessControlClass } from "../components/BusinessField";
import BusinessHeaderPortal from "../components/BusinessHeaderPortal";
import BusinessMetricCard from "../components/BusinessMetricCard";
import { BusinessTabRail } from "../components/BusinessTabs";
import { businessTabClass } from "../components/businessTabStyles";
import { useActiveBusinessContext } from "../directory/activeContext";
import { readBusinesses } from "../directory/businesses";
import { useFormatMoney } from "../finance/businessCurrency";

type Rank = { key: string; name: string; count: number; revenue: number };
type RevenuePoint = { label: string; services: number; products: number };
type Report = {
  cashFlow?: { stockCost: number; profit: number; income: number; expense: number; net: number } | null;
  corrections?: { count: number; minutes: number; revenue: number };
  previousRevenue: number;
  previousFrom: string;
  previousTo: string;
  cancelled: number;
  noShows: number;
  scheduled: number;
  retention?: Stats;
  serviceRevenue: number;
  productRevenue: number;
  paidBookings: number;
  series: RevenuePoint[];
  commissions?: Rank[];
  staff: Rank[];
  services: Rank[];
};
type Result = { key: string; report: Report } | { key: string; error: true };

const panel = "min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5";

function Ranking({ title, rows }: { title: string; rows: Rank[] }) {
  const t = useCustomerText();
  const money = useFormatMoney();

  return (
    <section className={panel}>
      <h2 className="font-bold text-slate-900">{title}</h2>
      {rows.length ? (
        <ol className="mt-3 max-h-80 divide-y divide-slate-100 overflow-y-auto">
          {rows.map((row) => (
            <li key={row.key} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <p className="break-words text-sm font-semibold">{row.name}</p>
                <p className="text-xs text-slate-500">
                  {row.count} · {t("ui.paidBookings")}
                </p>
              </div>
              <strong className="shrink-0 text-sm tabular-nums">{money(row.revenue)}</strong>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-3 text-sm text-slate-500">{t("ui.thereAreNoPaidBookingsInThis")}</p>
      )}
    </section>
  );
}

function RevenueChart({ points }: { points: RevenuePoint[] }) {
  const t = useCustomerText();
  const money = useFormatMoney();
  const peak = Math.max(0, ...points.map((point) => point.services + point.products));

  return (
    <section className={panel}>
      <h2 className="font-bold text-slate-900">{t("ui.revenueOverTime")}</h2>
      {peak ? (
        <>
          <div className="my-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-600">
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-brand-primary" />
              {t("ui.serviceRevenue")}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-slate-700" />
              {t("ui.productSales")}
            </span>
          </div>
          <ul className="max-h-72 space-y-2 overflow-y-auto pr-2">
            {points.map(({ label, services, products }) => (
              <li
                key={label}
                className="grid grid-cols-[3.25rem_minmax(0,1fr)_auto] items-center gap-2 text-xs sm:gap-4"
              >
                <span className="text-slate-500 tabular-nums">
                  {label.includes("-") ? `${label.slice(8)}.${label.slice(5, 7)}` : label}
                </span>
                <span aria-hidden="true" className="flex h-3 overflow-hidden rounded-sm bg-slate-100">
                  <span className="bg-brand-primary" style={{ width: `${(services / peak) * 100}%` }} />
                  <span className="bg-slate-700" style={{ width: `${(products / peak) * 100}%` }} />
                </span>
                <span
                  className="tabular-nums"
                  title={`${t("ui.serviceRevenue")} ${money(services)} · ${t("ui.productSales")} ${money(products)}`}
                >
                  {money(services + products)}
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-3 text-sm text-slate-500">{t("ui.noRevenueWasRecordedInThisPeriod")}</p>
      )}
    </section>
  );
}

export default function BusinessReports({ session }: { session: BusinessSession }) {
  const t = useCustomerText();
  const { language } = useLanguage();
  const money = useFormatMoney();
  const active = useActiveBusinessContext(session);
  const business = readBusinesses(session).find((item) => item.id === active?.businessId);
  const businessId = business?.id;
  const branches = business?.branches ?? [];
  const [preset, setPreset] = useState<Preset>("ui.today2");
  const [custom, setCustom] = useState(() => presetDates("ui.today2"));
  const [selection, setSelection] = useState({ businessId: "", branchId: "" });
  const [result, setResult] = useState<Result>();
  const [retry, setRetry] = useState(0);
  const { from, to } = preset === "ui.customRange" ? custom : presetDates(preset);
  const branchId =
    selection.businessId === businessId && branches.some((branch) => branch.id === selection.branchId)
      ? selection.branchId
      : "";
  const validPeriod = from <= to && Date.parse(to) - Date.parse(from) <= 365 * 86_400_000;
  const [revision, setRevision] = useState(0);
  useBookingUpdates(businessId, () => setRevision((value) => value + 1), true);
  const key = JSON.stringify([businessId, branchId, from, to, retry]);

  useEffect(() => {
    if (!businessId || !validPeriod) return;
    let activeRequest = true;
    const query = new URLSearchParams({ from, to });
    if (branchId) query.set("branchId", branchId);
    void partnerGet<{ report: Report }>(`${businessPath(businessId, "reports")}?${query}`)
      .then(({ report }) => {
        if (activeRequest) setResult({ key, report });
      })
      .catch(() => {
        if (activeRequest) setResult({ key, error: true });
      });
    return () => {
      activeRequest = false;
    };
  }, [businessId, branchId, from, to, validPeriod, key, revision]);

  const current = result?.key === key ? result : undefined;
  const report = current && "report" in current ? current.report : undefined;
  const dateFormat = new Intl.DateTimeFormat(language === "az" ? "en-GB" : language, {
    day: "numeric",
    month: language === "az" ? "2-digit" : "short",
    year: "numeric",
    timeZone: "UTC",
  });
  const startDate = new Date(`${from}T00:00:00Z`);
  const endDate = new Date(`${to}T00:00:00Z`);
  const periodLabel =
    validPeriod && (from === to ? dateFormat.format(startDate) : dateFormat.formatRange(startDate, endDate));

  return (
    <main className="mx-auto w-full max-w-7xl space-y-4 px-4 py-5 sm:px-7 sm:py-7">
      <BusinessHeaderPortal slot="subtitle">
        {t("ui.revenueSpecialistAndServiceResults")}
      </BusinessHeaderPortal>
      <section
        data-guide="reports.period"
        aria-label={t("ui.reportingPeriod")}
        className="space-y-3 border-b border-slate-100 pb-3"
      >
        <div className="flex flex-wrap items-center gap-2 sm:justify-between">
          <div
            className="min-w-0 max-w-full overflow-x-auto max-sm:w-full"
            role="group"
            data-guide="reports.period"
            aria-label={t("ui.reportingPeriod")}
          >
            <BusinessTabRail>
              {presets.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={preset === option}
                  className={businessTabClass(preset === option)}
                  onClick={() => setPreset(option)}
                >
                  {t(option)}
                </button>
              ))}
            </BusinessTabRail>
          </div>
          <select
            aria-label={t("ui.branch2")}
            className={`${businessControlClass} mt-0! sm:w-auto sm:max-w-64`}
            value={branchId}
            onChange={(event) => {
              setSelection({ businessId: businessId ?? "", branchId: event.target.value });
            }}
          >
            <option value="">{t("ui.allBranches")}</option>
            {branches.map((branch) => (
              <option key={branch.id} value={branch.id}>
                {branch.name}
              </option>
            ))}
          </select>
        </div>
        {preset === "ui.customRange" && (
          <div className="grid gap-2 sm:max-w-md sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold">{t("ui.startDate3")}</p>
              <BusinessDatePicker
                label={t("ui.startDate3")}
                value={from}
                onChange={(date) => setCustom((period) => ({ ...period, from: date }))}
              />
            </div>
            <div>
              <p className="text-xs font-semibold">{t("ui.endDate")}</p>
              <BusinessDatePicker
                label={t("ui.endDate")}
                value={to}
                onChange={(date) => setCustom((period) => ({ ...period, to: date }))}
              />
            </div>
          </div>
        )}
        {periodLabel && (
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
            <CalendarDays size={14} aria-hidden="true" />
            <span className="font-semibold text-slate-700">{periodLabel}</span>
            <span>{t("ui.byPaymentDateBakuTime")}</span>
          </p>
        )}
      </section>
      {!validPeriod && (
        <p role="alert" className={panel}>
          {t("ui.checkTheDateRangeYouCanSelect")}
        </p>
      )}
      {validPeriod && !current && (
        <p role="status" className={panel}>
          {t("ui.loadingReport")}
        </p>
      )}
      {validPeriod && current && "error" in current && (
        <div role="alert" className={panel}>
          <p>{t("ui.couldNotLoadTheReport")}</p>
          <button
            type="button"
            className="mt-2 min-h-11 rounded-xl bg-brand-primary px-4 text-sm font-bold"
            onClick={() => setRetry((count) => count + 1)}
          >
            {t("ui.tryAgain2")}
          </button>
        </div>
      )}
      {validPeriod && report && (
        <>
          {!!report.corrections?.count && (
            <div className="rounded-2xl bg-violet-50 p-4 font-semibold">
              {t("corr.list")} · {report.corrections.count} · {report.corrections.minutes} {t("corr.min")} ·{" "}
              {money(report.corrections.revenue)}
            </div>
          )}
          <section
            className="grid gap-3 sm:grid-cols-3"
            data-guide="reports.summary"
            aria-label={t("ui.financeOverview")}
          >
            <BusinessMetricCard
              label={t("ui.serviceRevenue")}
              value={money(report.serviceRevenue)}
              detail={t("ui.paidServices")}
              icon={Scissors}
              iconClassName="bg-brand-primary/40 text-slate-900"
            />
            <BusinessMetricCard
              label={t("ui.productSales")}
              value={money(report.productRevenue)}
              detail={t("ui.posSales")}
              icon={Package}
              iconClassName="bg-slate-100 text-slate-700"
            />
            <BusinessMetricCard
              label={t("ui.paidBookings")}
              value={report.paidBookings}
              detail={null}
              icon={CalendarCheck}
              iconClassName="bg-slate-100 text-slate-700"
            />
          </section>
          <Comparison report={report} />
          {report.cashFlow && (
            <section className={panel}>
              <h2 className="font-bold">{t("ops.flow")}</h2>
              <p className="mt-1 text-xs text-slate-500">{t(branchId ? "ops.branchFlow" : "ops.flowHint")}</p>
              <div className="mt-3 grid gap-2 md:grid-cols-3">
                {(["income", "expense", "net"] as const).map((k) => (
                  <div
                    key={k}
                    className={"min-w-0 rounded-xl p-3 " + (k === "net" ? "bg-lime-100" : "bg-slate-50")}
                  >
                    <span className="text-xs">{t("ops." + k)}</span>
                    <strong className="block break-all text-lg tabular-nums">
                      {money(report.cashFlow![k])}
                    </strong>
                  </div>
                ))}
              </div>
            </section>
          )}
          {report.cashFlow?.profit != null && (
            <section className={panel}>
              <div className="grid gap-3 sm:grid-cols-2">
                {(["stockCost", "profit"] as const).map((k) => (
                  <div key={k} className={k === "profit" ? "rounded-xl bg-lime-100 p-3" : "p-3"}>
                    <span className="text-sm">{t("ops." + k)}</span>
                    <strong className="block break-all text-xl">{money(report.cashFlow![k])}</strong>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-xs text-slate-500">{t("ops.profitHint")}</p>
            </section>
          )}
          <RevenueChart points={report.series} />
          {report.retention && <Retention stats={report.retention} />}
          <div className="grid gap-4 lg:grid-cols-2">
            <Ranking title={t("ui.bySpecialist")} rows={report.staff} />
            <Ranking title={t("ui.byService")} rows={report.services} />
            {!!report.commissions?.length && (
              <section className={panel}>
                <h2 className="font-bold">{t("checkout.commission")}</h2>
                {report.commissions.map((r) => (
                  <div
                    key={r.key}
                    className="flex flex-wrap justify-between gap-2 border-b border-slate-100 py-3 text-sm"
                  >
                    <span className="break-words">{r.name}</span>
                    <strong>{money(r.revenue)}</strong>
                  </div>
                ))}
              </section>
            )}
          </div>
        </>
      )}
    </main>
  );
}

function Comparison({ report: r }: { report: Report }) {
  const t = useCustomerText(),
    money = useFormatMoney();
  const current = r.serviceRevenue + r.productRevenue;
  const delta = current - r.previousRevenue;
  const date = (v: string) => v.split("-").reverse().join(".");
  return (
    <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-bold">{t("report.totalRevenue")}</h2>
        <strong className="break-all text-xl tabular-nums">{money(current)}</strong>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="text-slate-600">
          {t("report.previous")} · {date(r.previousFrom)} – {date(r.previousTo)}
          <p className="mt-1 font-semibold">{money(r.previousRevenue)}</p>
        </div>
        <span
          className={
            "max-w-full break-all rounded-xl px-3 py-2 font-bold " +
            (delta < 0 ? "bg-rose-50 text-rose-800" : "bg-lime-100 text-slate-900")
          }
        >
          {delta > 0 ? "+" : ""}
          {r.previousRevenue > 0 ? ((100 * delta) / r.previousRevenue).toFixed(1) + "%" : money(delta)}
        </span>
      </div>
      <h3 className="mt-4 border-t border-slate-100 pt-3 text-sm font-semibold">{t("report.byDate")}</h3>
      <div className="mt-2 grid gap-2 sm:grid-cols-3">
        {(["scheduled", "cancelled", "noShows"] as const).map((k) => (
          <div key={k} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 p-3 text-xs">
            <span>{t("report." + k)}</span>
            <b>{r[k]}</b>
          </div>
        ))}
      </div>
    </section>
  );
}
