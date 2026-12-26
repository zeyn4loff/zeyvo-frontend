import { useCustomerText } from "@/features/locale/customerText";
import { useFormatMoney } from "../finance/businessCurrency";
import { paymentLabels } from "./pos";
export default function CardSplit({
  amount,
  terminalId,
  terminals,
  total,
  onChange,
}: {
  amount: string;
  terminalId: string;
  terminals: { id: string; name: string }[];
  total: number;
  onChange: (value: string, id: string) => void;
}) {
  const t = useCustomerText(),
    money = useFormatMoney();
  if (!terminals.length) return null;
  return (
    <div className="my-2 min-w-0 space-y-2 rounded-2xl bg-slate-50 p-3 text-sm">
      <label className="flex min-h-11 items-center gap-2 font-semibold">
        <input
          className="size-5 accent-lime-500"
          type="checkbox"
          checked={!!amount}
          onChange={(e) => onChange(e.target.checked ? "0" : "", terminals[0].id)}
        />
        {t("checkout.split")}
      </label>
      {amount && (
        <>
          <label className="block">
            {t("checkout.card")}
            <input
              type="number"
              className="mt-1 block min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base"
              inputMode="decimal"
              min="0.01"
              max={Math.round(total * 100 - 1) / 100}
              step="0.01"
              value={amount === "0" ? "" : amount}
              placeholder="0.00"
              required
              onChange={(e) => onChange(e.target.value || "0", terminalId)}
            />
          </label>
          <select
            className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base"
            aria-label={t(paymentLabels.terminal)}
            value={terminalId}
            onChange={(e) => onChange(amount, e.target.value)}
          >
            {terminals.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
          <strong className="block">
            {t(paymentLabels.cash)} · {money(total - Number(amount))}
          </strong>
        </>
      )}
    </div>
  );
}
