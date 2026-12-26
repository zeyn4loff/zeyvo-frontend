import { paymentLabels } from "./pos";
import { useState } from "react";
import { useCustomerText } from "@/features/locale/customerText";
import { useFormatMoney } from "../finance/businessCurrency";
import { fetchPosSales, refundUnit } from "./posApi";
import type { PosSale, Refund } from "./pos";

export default function SaleHistory({ businessId, branchId }: { businessId: string; branchId: string }) {
  const t = useCustomerText(),
    money = useFormatMoney();
  const [rows, setRows] = useState<PosSale[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [confirm, setConfirm] = useState("");
  const [page, setPage] = useState(1),
    [search, setSearch] = useState(""),
    [query, setQuery] = useState("");
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  async function load(sale?: PosSale, item?: Refund, next = page, filter = search) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const filters = "?" + new URLSearchParams({ branch: branchId, page: String(next), search: filter });
      const list =
        sale && item
          ? await refundUnit(businessId, sale.id, item, filters)
          : await fetchPosSales(businessId, filters);
      setPage(next);
      setSearch(filter);
      setQuantities({});
      setRows(list.filter((s) => s.branchId === branchId));
      if (item) {
        window.dispatchEvent(new Event("zeyvo-pos-sale"));
        setMessage(t("checkout.returned") + " · " + money(item.amount));
      }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : t("checkout.failed"));
    } finally {
      setBusy(false);
      setConfirm("");
    }
  }
  return (
    <details
      className="min-w-0 rounded-2xl border border-slate-200 p-3 text-sm"
      onToggle={(e) => {
        if (e.currentTarget.open) void load();
      }}
    >
      <summary className="cursor-pointer py-3 font-bold">{t("checkout.history")}</summary>
      <div className="flex min-w-0 gap-2">
        <input
          type="search"
          maxLength={100}
          placeholder={t("checkout.lookup")}
          className="min-h-11 min-w-0 flex-1 rounded-xl border border-slate-200 px-2 text-base"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void load(undefined, undefined, 1, query);
            }
          }}
        />
        <button
          type="button"
          disabled={busy}
          className="rounded-xl bg-brand-primary px-3"
          onClick={() => void load(undefined, undefined, 1, query)}
        >
          {t("checkout.find")}
        </button>
      </div>
      {!busy && !rows.length && <p>{t("checkout.none")}</p>}
      {(page > 1 || rows.length === 20) && (
        <div className="flex items-center justify-between">
          <button
            type="button"
            className="size-11"
            disabled={busy || page <= 1}
            onClick={() => void load(undefined, undefined, page - 1)}
          >
            ←
          </button>
          {page}
          <button
            type="button"
            className="size-11"
            disabled={busy || rows.length < 20}
            onClick={() => void load(undefined, undefined, page + 1)}
          >
            →
          </button>
        </div>
      )}
      <div role="status">{busy ? "…" : message}</div>
      {rows.map((s) => (
        <details key={s.id} className="border-t border-slate-100 py-2">
          <summary className="cursor-pointer break-words py-2 font-semibold">
            {s.number} · {money(s.total)}
            <span className="block text-xs text-slate-500">{s.clientName}</span>
          </summary>
          {s.receiptStatus && (
            <p className="py-1 text-xs">
              WhatsApp PDF ·{" "}
              {t(
                s.receiptStatus === "sent"
                  ? "checkout.waSent"
                  : s.receiptStatus === "failed"
                    ? "checkout.waFailed"
                    : s.receiptStatus === "skipped"
                      ? "checkout.waSkipped"
                      : "checkout.waPending",
              )}
            </p>
          )}
          {!!s.returnedAmount && (
            <p>
              {t("checkout.returned")} · {money(s.returnedAmount)}
            </p>
          )}
          {s.lines.map((l) => (
            <p key={l.productId}>
              {l.name} × {l.quantity}
            </p>
          ))}
          {s.refunds?.map((r) => {
            const key = s.id + r.productId;
            const quantity = quantities[key] ?? 1;
            const amount =
              (Math.round(((r.start + quantity * r.priceCents) * r.net) / r.gross) -
                Math.round((r.start * r.net) / r.gross)) /
              100;
            const card = Math.min(amount, Math.max(0, (s.cardAmount ?? 0) - (s.returnedAmount ?? 0)));
            return (
              <div key={key} className="my-2 rounded-xl bg-slate-50 p-2">
                {r.name} · {money(amount)}
                <label className="my-2 flex flex-wrap items-center justify-between gap-2">
                  {t("checkout.qty")}
                  <input
                    className="min-h-11 w-20 rounded-xl border border-slate-200 px-2 text-base"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={r.remaining}
                    disabled={busy}
                    value={quantity}
                    onChange={(e) => {
                      setConfirm("");
                      setQuantities({
                        ...quantities,
                        [key]: Math.max(1, Math.min(r.remaining, Math.floor(Number(e.target.value)))),
                      });
                    }}
                  />
                </label>
                {confirm === key && card > 0 && (
                  <div className="mb-2 text-xs">
                    <p className="font-bold">
                      {t(paymentLabels.terminal)} · {money(card)} / {t(paymentLabels.cash)} ·{" "}
                      {money(amount - card)}
                    </p>
                    {t("checkout.registerOnly")}
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    className="min-h-11 flex-1 rounded-xl bg-brand-primary px-3 font-bold"
                    onClick={() =>
                      confirm === key ? void load(s, { ...r, quantity, amount }) : setConfirm(key)
                    }
                  >
                    {t(confirm === key ? "checkout.confirmReturn" : "checkout.refundItems")}
                  </button>
                  {confirm === key && (
                    <button type="button" className="min-h-11 px-2" onClick={() => setConfirm("")}>
                      {t("ui.cancel")}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          {s.refunds?.length === 0 && <p>{t("checkout.returned")}</p>}
        </details>
      ))}
    </details>
  );
}
