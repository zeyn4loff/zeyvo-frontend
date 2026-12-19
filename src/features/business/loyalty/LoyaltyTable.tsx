import ResponsiveTable from "../components/ResponsiveTable";
import { useCurrencySymbol } from "../finance/businessCurrency";
import { BookOpen, Pencil, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import type { GiftCard, LoyaltyRule, LoyaltyTab, Subscription } from "./loyalty";
import EmptyState from "../../../components/common/EmptyState";
import LocalizedText from "@/features/locale/LocalizedText";
import { useCustomerText } from "@/features/locale/customerText";

type Entry = LoyaltyRule | GiftCard | Subscription;
type Props = {
  tab: LoyaltyTab;
  entries: Entry[];
  onEdit: (entry: Entry) => void;
  onDelete: (entry: Entry) => void;
  onCreate: () => void;
};
const gradients: Record<string, string> = {
  slate: "from-slate-700 via-slate-800 to-slate-900",
  silver: "from-slate-400 via-slate-500 to-slate-600",
  amber: "from-amber-500 via-amber-600 to-amber-700",
  purple: "from-purple-700 via-purple-800 to-indigo-900",
  emerald: "from-emerald-600 via-emerald-700 to-teal-800",
  rose: "from-rose-500 via-rose-600 to-pink-700",
};
const cell = "whitespace-nowrap px-4 py-3.5";
function Badge({
  children,
  tone = "slate",
}: {
  children: ReactNode;
  tone?: "slate" | "blue" | "emerald" | "amber" | "purple";
}) {
  const colors = {
    slate: "bg-slate-100 text-slate-700 border-slate-200",
    blue: "bg-blue-50 text-blue-700 border-blue-200/60",
    emerald: "bg-emerald-50 text-emerald-700 border-emerald-200/60",
    amber: "bg-amber-50 text-amber-800 border-amber-200/60",
    purple: "bg-purple-50 text-purple-700 border-purple-200/60",
  };
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2.5 py-1 text-[11px] font-bold ${colors[tone]}`}
    >
      {children}
    </span>
  );
}
function CardMark({ color, book = false }: { color?: string; book?: boolean }) {
  return (
    <span
      className={`flex h-7 w-11 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br shadow-sm ${gradients[color ?? "slate"] ?? gradients.slate}`}
    >
      {book ? (
        <BookOpen size={15} className="text-white" />
      ) : (
        <span className="h-1.5 w-2.5 rounded-sm bg-white/30" />
      )}
    </span>
  );
}
export default function LoyaltyTable({ tab, entries, onEdit, onDelete, onCreate }: Props) {
  const translateUi = useCustomerText();
  const currencySign = useCurrencySymbol();
  const headers =
    tab === "cards_cashback"
      ? [
          "Kart / qayda adı",
          "Proqram tipi",
          "Faiz dərəcəsi",
          "Minimum məbləğ",
          "Müddət, gün",
          "Kimlərə tətbiq olunur",
          "Status",
          "Fəaliyyət",
        ]
      : tab === "gift_cards"
        ? [
            "Hədiyyə kartının adı",
            "Tipi",
            "Nominal",
            "Satış qiyməti",
            "Müddət, gün",
            "İstifadə qaydası",
            "Satış vəziyyəti",
            "Status",
            "Fəaliyyət",
          ]
        : [
            "Abunəlik adı",
            "Ziyarət sayı",
            "Müddət",
            "Qiymət",
            "Xidmət təyinatı",
            "Qaydalar",
            "Satış vəziyyəti",
            "Status",
            "Əməliyyatlar",
          ];
  if (!entries.length)
    return (
      <EmptyState
        icon={BookOpen}
        title={translateUi("ui.noDataFound")}
        description={translateUi("ui.changeTheSearchOrCreateANew")}
        actionLabel={translateUi("ui.createNew")}
        onAction={onCreate}
      />
    );
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
      <div className="max-w-full overflow-x-auto">
        <ResponsiveTable className="w-full min-w-[960px] text-left text-xs text-slate-600">
          <thead className="border-b border-slate-100 bg-slate-50 font-semibold text-slate-500">
            <tr>
              {headers.map((h) => (
                <th key={h} className="whitespace-nowrap px-4 py-3 first:pl-5 last:text-right">
                  <LocalizedText value={h} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium">
            {entries.map((entry) => (
              <tr key={entry.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3.5 pl-5">
                  <button
                    type="button"
                    onClick={() => onEdit(entry)}
                    className="flex cursor-pointer items-center gap-3 text-left"
                  >
                    <CardMark color={entry.color} book={"visitsCount" in entry} />
                    <span className="min-w-0">
                      <span className="block font-bold text-slate-900 hover:text-amber-800">
                        {entry.name}
                      </span>
                      <span className="block text-[11px] text-slate-400">
                        {"percent" in entry
                          ? translateUi("ui.loyaltyCard")
                          : "nominal" in entry
                            ? translateUi("ui.giftCard2")
                            : `${translateUi("ui.totalSold2")} ${entry.soldCount} ${translateUi("ui.pcs")}`}
                      </span>
                    </span>
                  </button>
                </td>
                {"percent" in entry ? (
                  <>
                    <td className={cell}>
                      <Badge tone={entry.type === "discount" ? "blue" : "emerald"}>
                        {entry.type === "discount"
                          ? translateUi("ui.discount")
                          : translateUi("ui.cashbackBonuses")}
                      </Badge>
                    </td>
                    <td className={cell}>
                      <Badge tone={entry.type === "discount" ? "blue" : "emerald"}>
                        {entry.type === "discount" ? "−" : "+"}
                        {entry.percent}%{" "}
                        {entry.type === "discount" ? translateUi("ui.discount") : translateUi("ui.cashback3")}
                      </Badge>
                    </td>
                    <td className={`${cell} tabular-nums font-semibold`}>
                      {entry.minAmount
                        ? `${entry.minAmount.toFixed(2)} ${currencySign}`
                        : translateUi("ui.unlimited")}
                    </td>
                    <td className={cell}>
                      {entry.durationDays
                        ? `${entry.durationDays} ${translateUi("ui.day")}`
                        : translateUi("ui.indefinite")}
                    </td>
                    <td className={cell}>
                      <Badge tone={entry.target === "new" ? "purple" : "slate"}>
                        {entry.target === "new"
                          ? translateUi("ui.newCustomersOnly")
                          : translateUi("ui.allCustomers")}
                      </Badge>
                    </td>
                  </>
                ) : "nominal" in entry ? (
                  <>
                    <td className={cell}>
                      <Badge tone={entry.type === "service" ? "blue" : "amber"}>
                        {entry.type === "service"
                          ? translateUi("ui.specialService")
                          : translateUi("ui.generalCard")}
                      </Badge>
                      <span className="mt-0.5 block max-w-36 truncate text-[11px] text-slate-500">
                        {entry.type === "service" ? entry.serviceName : translateUi("ui.allServices")}
                      </span>
                    </td>
                    <td className={`${cell} tabular-nums font-bold text-slate-900`}>
                      {entry.nominal.toFixed(2)} {currencySign}
                    </td>
                    <td className={`${cell} tabular-nums font-bold text-slate-900`}>
                      {entry.salePrice.toFixed(2)} {currencySign}{" "}
                      {entry.salePrice < entry.nominal && (
                        <Badge tone="blue">
                          −{(entry.nominal - entry.salePrice).toFixed(0)} {currencySign}
                        </Badge>
                      )}
                    </td>
                    <td className={cell}>
                      {entry.durationDays
                        ? `${entry.durationDays} ${translateUi("ui.day")}`
                        : translateUi("ui.indefinite")}
                    </td>
                    <td className={cell}>
                      {entry.usageLimit
                        ? `${entry.usageLimit} ${translateUi("ui.times")}`
                        : translateUi("ui.unlimited2")}
                      <span className="block text-[11px] text-emerald-700">
                        {entry.allowPartial !== false
                          ? translateUi("ui.theBalanceIsKept")
                          : translateUi("ui.once")}
                      </span>
                    </td>
                    <td className={cell}>
                      <Badge tone={entry.availableForSale ? "emerald" : "slate"}>
                        {entry.availableForSale
                          ? translateUi("ui.activeInSales")
                          : translateUi("ui.notForSale")}
                      </Badge>
                    </td>
                  </>
                ) : (
                  <>
                    <td className={cell}>
                      <Badge>
                        {entry.visitsCount} <LocalizedText value={"ui.visit"} />
                      </Badge>
                    </td>
                    <td className={cell}>
                      {entry.validityDays
                        ? `${entry.validityDays} ${translateUi("ui.day")}`
                        : translateUi("ui.unlimited2")}
                    </td>
                    <td className={`${cell} tabular-nums font-bold text-slate-900`}>
                      {entry.price.toFixed(2)} {currencySign}
                    </td>
                    <td className={cell}>
                      <Badge tone={entry.onlyAssignedServices === false ? "emerald" : "purple"}>
                        {entry.onlyAssignedServices === false
                          ? translateUi("ui.allServices")
                          : translateUi("ui.designatedOnly")}
                      </Badge>
                      {entry.onlyAssignedServices !== false && (
                        <span className="mt-0.5 block max-w-44 truncate text-[11px] text-slate-500">
                          {entry.serviceNames || translateUi("ui.servicesNotSelected")}
                        </span>
                      )}
                    </td>
                    <td className={cell}>
                      <span className="block text-[11px]">
                        {entry.availableOnline
                          ? translateUi("ui.orderOnline")
                          : translateUi("ui.internalOnly")}
                      </span>
                      {entry.rollover && (
                        <span className="text-[11px] text-blue-700">
                          <LocalizedText value={"ui.carryOverTheVisit"} />
                        </span>
                      )}
                    </td>
                    <td className={cell}>
                      <Badge tone={entry.availableForSale ? "emerald" : "slate"}>
                        {entry.availableForSale
                          ? translateUi("ui.activeInSales")
                          : translateUi("ui.notForSale")}
                      </Badge>
                    </td>
                  </>
                )}
                <td className={cell}>
                  <Badge tone={entry.status === "active" ? "emerald" : "slate"}>
                    {entry.status === "active" ? translateUi("ui.active2") : translateUi("ui.inactive")}
                  </Badge>
                </td>
                <td className={`${cell} text-right`}>
                  <button
                    type="button"
                    onClick={() => onEdit(entry)}
                    aria-label={`${entry.name} ${translateUi("ui.edit2")}`}
                    className="inline-flex size-9 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-800"
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(entry)}
                    aria-label={`${entry.name} ${translateUi("ui.delete")}`}
                    className="inline-flex size-9 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </ResponsiveTable>
      </div>
    </div>
  );
}
