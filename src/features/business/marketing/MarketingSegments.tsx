import { CircleDollarSign, Info, Plus, TriangleAlert, UsersRound } from "lucide-react";
import MarketingMetrics, { type MarketingMetric } from "./MarketingMetrics";
import type { Segment } from "./marketing";
import LocalizedText from "@/features/locale/LocalizedText";

const colors: Record<string, string> = {
  purple: "border-purple-200 bg-purple-50 text-purple-700",
  emerald: "border-emerald-200 bg-emerald-50 text-emerald-700",
  amber: "border-amber-200 bg-amber-50 text-amber-800",
  rose: "border-rose-200 bg-rose-50 text-rose-700",
  blue: "border-blue-200 bg-blue-50 text-blue-700",
};
export default function MarketingSegments({
  segments,
  onCampaign,
}: {
  segments: Segment[];
  onCampaign: (segment: Segment) => void;
}) {
  const metrics: MarketingMetric[] = [
    {
      title: "Müştəri seqmentləri",
      value: segments.length,
      unit: "qrup",
      detail: "Müştəri məlumatlarına görə qruplar",
      icon: UsersRound,
      tone: "purple",
    },
    {
      title: "Seqmentlənmiş auditoriya",
      value: segments.reduce((sum, item) => sum + item.clientCount, 0),
      unit: "nəfər",
      detail: "Baza üzrə qruplaşdırılmış müştərilər",
      icon: Info,
      tone: "blue",
    },
    {
      title: "VIP müştərilər",
      value: segments.find((item) => item.target === "vip")?.clientCount ?? 0,
      unit: "nəfər",
      detail: "Ən yüksək gəlir gətirən qrup",
      icon: CircleDollarSign,
      tone: "emerald",
    },
    {
      title: "Risk qrupu (Passivlər)",
      value: segments.find((item) => item.target === "risk")?.clientCount ?? 0,
      unit: "nəfər",
      detail: "Qaytarılma aksiyası tələb olunur",
      icon: TriangleAlert,
      tone: "amber",
    },
  ];
  return (
    <div className="space-y-6">
      <MarketingMetrics items={metrics} />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {segments.map((segment) => (
          <article
            key={segment.id}
            className="flex flex-col justify-between space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm"
          >
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <span
                  className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${colors[segment.color] ?? colors.purple}`}
                >
                  {segment.name}
                </span>
                <strong className="shrink-0 font-mono text-sm">
                  {segment.clientCount} <LocalizedText value={"ui.persons"} />
                </strong>
              </div>
              <p className="text-xs leading-relaxed text-slate-500">{segment.description}</p>
              <p className="font-mono text-[11px] text-slate-400">
                <LocalizedText value={"ui.condition"} />{" "}
                <span className="font-semibold text-slate-600">{segment.criteria}</span>
              </p>
            </div>
            <div className="flex flex-wrap items-end justify-between gap-3 border-t border-slate-100 pt-3">
              <div>
                <span className="block text-[10px] font-semibold text-slate-400">
                  <LocalizedText value={"ui.averageReceipt"} />
                </span>
                <strong className="font-mono text-xs">{segment.avgCheck.toFixed(2)} ₼</strong>
              </div>
              <div>
                <span className="block text-[10px] font-semibold text-slate-400">
                  <LocalizedText value={"ui.totalIncome"} />
                </span>
                <strong className="font-mono text-xs">{segment.totalRevenue.toFixed(2)} ₼</strong>
              </div>
              <button
                type="button"
                onClick={() => onCampaign(segment)}
                className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-slate-900 px-3 text-xs font-bold text-brand-primary"
              >
                <Plus size={14} />
                <LocalizedText value={"ui.campaign"} />
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
