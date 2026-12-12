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

const presets = ["Bu gün", "Dünən", "Son 7 gün", "Bu ay", "Tarix aralığı"] as const;
type Preset = typeof presets[number];
type Period = { from: string; to: string };
type Rank = { key: string; name: string; count: number; revenue: number };
type RevenuePoint = { label: string; services: number; products: number };
type Report = {
  serviceRevenue: number;
  productRevenue: number;
  paidBookings: number;
  series: RevenuePoint[];
  staff: Rank[];
  services: Rank[];
};
type Result = { key: string; report: Report } | { key: string; error: true };

const panel = "min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5";
const bakuDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Baku", year: "numeric", month: "2-digit", day: "2-digit" });

function presetDates(preset: Preset): Period {
  const today = bakuDate.format(new Date());
  const daysBack = preset === "Dünən" ? 1 : preset === "Son 7 gün" ? 6 : 0;
  const start = new Date(`${today}T00:00:00Z`);
  start.setUTCDate(start.getUTCDate() - daysBack);
  const from = preset === "Bu ay" ? `${today.slice(0, 7)}-01` : start.toISOString().slice(0, 10);
  return { from, to: preset === "Dünən" ? from : today };
}

function Ranking({ title, rows }: { title: string; rows: Rank[] }) {
  const t = useCustomerText();
  const money = useFormatMoney();

  return <section className={panel}>
    <h2 className="font-bold text-slate-900">{title}</h2>
    {rows.length ? <ol className="mt-3 max-h-80 divide-y divide-slate-100 overflow-y-auto">
      {rows.map((row) => (
        <li key={row.key} className="flex items-center justify-between gap-3 py-2.5">
          <div className="min-w-0">
            <p className="break-words text-sm font-semibold">{row.name}</p>
            <p className="text-xs text-slate-500">{row.count} · {t("Ödənilmiş rezervasiyalar")}</p>
          </div>
          <strong className="shrink-0 text-sm tabular-nums">{money(row.revenue)}</strong>
        </li>
      ))}
    </ol> : <p className="mt-3 text-sm text-slate-500">{t("Bu dövrdə ödənilmiş rezervasiya yoxdur.")}</p>}
  </section>;
}

function RevenueChart({ points }: { points: RevenuePoint[] }) {
  const t = useCustomerText();
  const money = useFormatMoney();
  const peak = Math.max(0, ...points.map((point) => point.services + point.products));

  return <section className={panel}>
    <h2 className="font-bold text-slate-900">{t("Dövr üzrə dövriyyə")}</h2>
    {peak ? <>
      <div className="my-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-600">
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-brand-primary" />{t("Xidmət gəliri")}</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-slate-700" />{t("Məhsul satışları")}</span>
      </div>
      <ul className="max-h-72 space-y-2 overflow-y-auto pr-2">
        {points.map(({ label, services, products }) => (
          <li key={label} className="grid grid-cols-[3.25rem_minmax(0,1fr)_auto] items-center gap-2 text-xs sm:gap-4">
            <span className="text-slate-500 tabular-nums">{label.includes("-") ? `${label.slice(8)}.${label.slice(5, 7)}` : label}</span>
            <span aria-hidden="true" className="flex h-3 overflow-hidden rounded-sm bg-slate-100">
              <span className="bg-brand-primary" style={{ width: `${services / peak * 100}%` }} />
              <span className="bg-slate-700" style={{ width: `${products / peak * 100}%` }} />
            </span>
            <span className="tabular-nums" title={`${t("Xidmət gəliri")} ${money(services)} · ${t("Məhsul satışları")} ${money(products)}`}>{money(services + products)}</span>
          </li>
        ))}
      </ul>
    </> : <p className="mt-3 text-sm text-slate-500">{t("Bu dövrdə dövriyyə qeydə alınmayıb.")}</p>}
  </section>;
}

export default function BusinessReports({ session }: { session: BusinessSession }) {
  const t = useCustomerText();
  const { language } = useLanguage();
  const money = useFormatMoney();
  const active = useActiveBusinessContext(session);
  const business = readBusinesses(session).find((item) => item.id === active?.businessId);
  const businessId = business?.id;
  const branches = business?.branches ?? [];
  const [preset, setPreset] = useState<Preset>("Bu gün");
  const [custom, setCustom] = useState(() => presetDates("Bu gün"));
  const [selection, setSelection] = useState({ businessId: "", branchId: "" });
  const [result, setResult] = useState<Result>();
  const [retry, setRetry] = useState(0);
  const { from, to } = preset === "Tarix aralığı" ? custom : presetDates(preset);
  const branchId = selection.businessId === businessId && branches.some((branch) => branch.id === selection.branchId) ? selection.branchId : "";
  const validPeriod = from <= to && Date.parse(to) - Date.parse(from) <= 365 * 86_400_000;
  const key = JSON.stringify([businessId, branchId, from, to, retry]);

  useEffect(() => {
    if (!businessId || !validPeriod) return;
    let activeRequest = true;
    const query = new URLSearchParams({ from, to });
    if (branchId) query.set("branchId", branchId);
    void partnerGet<{ report: Report }>(`${businessPath(businessId, "reports")}?${query}`)
      .then(({ report }) => { if (activeRequest) setResult({ key, report }); })
      .catch(() => { if (activeRequest) setResult({ key, error: true }); });
    return () => { activeRequest = false; };
  }, [businessId, branchId, from, to, validPeriod, key]);

  const current = result?.key === key ? result : undefined;
  const report = current && "report" in current ? current.report : undefined;
  const dateFormat = new Intl.DateTimeFormat(language, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const startDate = new Date(`${from}T00:00:00Z`);
  const endDate = new Date(`${to}T00:00:00Z`);
  const periodLabel = validPeriod && (from === to ? dateFormat.format(startDate) : dateFormat.formatRange(startDate, endDate));

  return <main className="mx-auto w-full max-w-7xl space-y-4 px-4 py-5 sm:px-7 sm:py-7">
    <BusinessHeaderPortal slot="subtitle">{t("Dövriyyə, ustalar və xidmətlər üzrə nəticələr")}</BusinessHeaderPortal>
    <section aria-label={t("Hesabat dövrü")} className="space-y-3 border-b border-slate-100 pb-3">
      <div className="flex flex-wrap items-center gap-2 sm:justify-between">
        <div className="min-w-0 max-w-full overflow-x-auto" role="group" aria-label={t("Hesabat dövrü")}>
          <BusinessTabRail>
            {presets.map((option) => <button key={option} type="button" aria-pressed={preset === option}
              className={businessTabClass(preset === option)} onClick={() => setPreset(option)}>{t(option)}</button>)}
          </BusinessTabRail>
        </div>
        <select aria-label={t("Filial")} className={`${businessControlClass} mt-0! sm:w-auto sm:max-w-64`} value={branchId} onChange={(event) => {
            setSelection({ businessId: businessId ?? "", branchId: event.target.value });
        }}>
          <option value="">{t("Bütün filiallar")}</option>
          {branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
        </select>
      </div>
      {preset === "Tarix aralığı" && <div className="grid gap-2 sm:max-w-md sm:grid-cols-2">
        <div><p className="text-xs font-semibold">{t("Başlanğıc tarixi")}</p><BusinessDatePicker label={t("Başlanğıc tarixi")} value={from} onChange={(date) => setCustom((period) => ({ ...period, from: date }))} /></div>
        <div><p className="text-xs font-semibold">{t("Bitmə tarixi")}</p><BusinessDatePicker label={t("Bitmə tarixi")} value={to} onChange={(date) => setCustom((period) => ({ ...period, to: date }))} /></div>
      </div>}
      {periodLabel && <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
        <CalendarDays size={14} aria-hidden="true" />
        <span className="font-semibold text-slate-700">{periodLabel}</span>
        <span>{t("Ödəniş tarixinə görə (Bakı vaxtı)")}</span>
      </p>}
    </section>
    {!validPeriod && <p role="alert" className={panel}>{t("Tarix aralığını yoxlayın. Maksimum 366 gün seçə bilərsiniz.")}</p>}
    {validPeriod && !current && <p role="status" className={panel}>{t("Hesabat yüklənir…")}</p>}
    {validPeriod && current && "error" in current && <div role="alert" className={panel}>
      <p>{t("Hesabatı yükləmək mümkün olmadı.")}</p>
      <button type="button" className="mt-2 min-h-11 rounded-xl bg-brand-primary px-4 text-sm font-bold" onClick={() => setRetry((count) => count + 1)}>{t("Yenidən yoxla")}</button>
    </div>}
    {validPeriod && report && <>
      <section className="grid gap-3 sm:grid-cols-3" aria-label={t("Maliyyə xülasəsi")}>
        <BusinessMetricCard label={t("Xidmət gəliri")} value={money(report.serviceRevenue)} detail={t("Ödənilmiş xidmətlər")} icon={Scissors} iconClassName="bg-brand-primary/40 text-slate-900" />
        <BusinessMetricCard label={t("Məhsul satışları")} value={money(report.productRevenue)} detail={t("Kassa satışları (POS)")} icon={Package} iconClassName="bg-slate-100 text-slate-700" />
        <BusinessMetricCard label={t("Ödənilmiş rezervasiyalar")} value={report.paidBookings} detail={null} icon={CalendarCheck} iconClassName="bg-slate-100 text-slate-700" />
      </section>
      <RevenueChart points={report.series} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Ranking title={t("Ustalar üzrə")} rows={report.staff} />
        <Ranking title={t("Xidmətlər üzrə")} rows={report.services} />
      </div>
    </>}
  </main>;
}
