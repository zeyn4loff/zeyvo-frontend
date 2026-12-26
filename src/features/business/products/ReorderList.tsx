import { useCustomerText } from "@/features/locale/customerText";
import { useFormatMoney } from "../finance/businessCurrency";
import type { Product } from "./products";
export function ReorderList({ products }: { products: Product[] }) {
  const t = useCustomerText(),
    money = useFormatMoney();
  const rows = products
    .filter((p) => p.quantity <= p.minimum)
    .map((p) => ({ ...p, need: Math.max(1, Math.ceil(p.minimum - p.quantity)) }))
    .sort((a, b) => a.quantity - b.quantity);
  if (!rows.length) return null;
  return (
    <details className="min-w-0 rounded-2xl border border-slate-200 bg-white p-3 sm:p-4">
      <summary className="min-h-11 cursor-pointer break-words py-2 text-sm font-bold">
        {t("ops.reorder")} · {rows.length}
      </summary>
      <p className="text-xs text-slate-500">{t("ops.stockHint")}</p>
      <div className="mt-3 max-h-80 overflow-y-auto">
        {rows.map((p) => (
          <div
            key={p.warehouseId + p.id}
            className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 py-3 text-sm"
          >
            <div className="min-w-0 break-words">
              <b>{p.name}</b>
              <p className="break-all text-xs text-slate-500">
                {p.sku} · {p.quantity} / {p.minimum} {t(p.unit)}
              </p>
            </div>
            <div className="flex max-w-full flex-wrap items-center gap-2">
              <span className="rounded-lg bg-lime-100 px-2 py-1 text-xs font-bold">
                +{p.need} {t(p.unit)}
              </span>
              <span className="break-all">{money(p.need * p.cost)}</span>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-3 break-words text-sm font-bold">
        {t("ops.estimate")} · {money(rows.reduce((sum, p) => sum + p.need * p.cost, 0))}
      </p>
    </details>
  );
}

export function ExpiryList({ products }: { products: Product[] }) {
  const t = useCustomerText();
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Baku" }).format(new Date());
  const limit = new Date(Date.parse(today) + 30 * 86400000).toISOString().slice(0, 10);
  const rows = products
    .filter((p) => p.quantity > 0 && p.expiresOn && p.expiresOn <= limit)
    .sort((a, b) => a.expiresOn!.localeCompare(b.expiresOn!));
  if (!rows.length) return null;
  const past = rows.filter((p) => p.expiresOn! < today).length;
  return (
    <details className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm">
      <summary className="cursor-pointer py-2 font-bold">
        {t("ops.soon")} · {rows.length - past}{" "}
        {past > 0 && (
          <span className="text-rose-700">
            {t("ops.expired")} · {past}
          </span>
        )}
      </summary>
      <div className="max-h-64 overflow-auto">
        {rows.map((p) => (
          <div key={p.id} className="flex flex-wrap justify-between gap-2 py-2">
            <span className="break-all">
              {p.name} {p.sku}
            </span>
            <b className={p.expiresOn! < today ? "text-rose-700" : ""}>{p.expiresOn}</b>
          </div>
        ))}
      </div>
    </details>
  );
}
