import CardSplit from "../pos/CardSplit";
import { splitFields } from "../pos/splitFields";
import type { CheckoutCart } from "./bookingApi";
import { useProducts } from "../products/useProducts";
import { useState, type FormEvent } from "react";
import type { BusinessSession } from "../auth/businessSession";
import { balance, phoneDigits, type Client } from "../clients/clients";
import BusinessFormDialog from "../components/BusinessFormDialog";
import type { FinanceData } from "../finance/finance";
import { paymentLabels, type PaymentMethod } from "../pos/pos";
import type { Booking } from "./bookings";
import LocalizedText from "@/features/locale/LocalizedText";
import { useCustomerText } from "@/features/locale/customerText";

export default function BookingCheckoutDialog({
  session,
  booking,
  accounts,
  clients,
  initialMethod = "cash",
  onClose,
  onConfirm,
}: {
  session: BusinessSession;
  booking: Booking;
  accounts: FinanceData["accounts"];
  clients: Client[];
  initialMethod?: PaymentMethod;
  onClose: () => void;
  onConfirm: (
    method: PaymentMethod,
    accountId: string,
    purchase?: CheckoutCart,
  ) => Promise<string | null> | string | null;
}) {
  const translateUi = useCustomerText();
  const { data: stock, error: stockError, loading } = useProducts(session);
  const extra = !!booking.paymentMethod || (!!booking.correctionOf && booking.status === "Tamamlandı");
  const [token] = useState(() => crypto.randomUUID());
  const [discount, setDiscount] = useState("");
  const [picker, setPicker] = useState(extra);
  const [query, setQuery] = useState("");
  const [qty, setQty] = useState<Record<string, number>>({});
  const [received, setReceived] = useState("");
  const products = stock.products.filter(
    (p) =>
      p.kind === "retail" &&
      p.price > 0 &&
      stock.warehouses.some((w) => w.id === p.warehouseId && w.branchId === booking.branchId),
  );
  const selected = products.filter((p) => qty[p.id] > 0);
  const stale = Object.entries(qty).some(
    ([id, count]) => count > 0 && !selected.some((p) => p.id === id && p.quantity >= count),
  );
  const warehouseId = selected[0]?.warehouseId;
  const total =
    ((extra ? 0 : Math.round(booking.price * 100)) -
      (selected.length ? Math.round(Number(discount) * 100) : 0) +
      selected.reduce((sum, p) => sum + Math.round(p.price * 100) * qty[p.id], 0)) /
    100;

  const update = (id: string, count: number) => {
    setQty((prev) => ({ ...prev, [id]: count }));
    setDiscount("");
    setReceived("");
  };
  const visible = products.filter(
    (p) =>
      p.quantity > 0 &&
      (!warehouseId || p.warehouseId === warehouseId) &&
      !qty[p.id] &&
      [p.name, p.sku].join(" ").toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()),
  );

  const client = clients.find(
    (item) =>
      item.id === booking.clientId ||
      (phoneDigits(booking.phone).length >= 9 && phoneDigits(item.phone) === phoneDigits(booking.phone)),
  );
  const [method, setMethod] = useState<PaymentMethod>(initialMethod);
  const [accountId, setAccountId] = useState(
    accounts.find((account) => account.type === (initialMethod === "terminal" ? "pos" : "cash"))?.id ?? "",
  );
  const [split, setSplit] = useState<PaymentMethod | "">("");
  const [serviceAccount, setServiceAccount] = useState("");
  const separate =
    booking.price > 0 && !extra && !!selected.length && split && split !== method ? split : undefined;
  const [portion, setPortion] = useState(""),
    [terminal, setTerminal] = useState("");
  const allowSplit = method === "cash" && !separate;
  const allocation = allowSplit ? splitFields(portion, terminal, total) : {};
  const cashDue =
    Math.round(
      ((method === "cash" ? total - (allocation.cardAmount ?? 0) - (separate ? booking.price : 0) : 0) +
        (separate === "cash" ? booking.price : 0)) *
        100,
    ) / 100;
  const change = Math.round((Number(received) - cashDue) * 100) / 100;
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  function chooseMethod(next: PaymentMethod) {
    setReceived("");
    setPortion("");
    setMethod(next);
    if (next === "cash" || next === "terminal")
      setAccountId(accounts.find((account) => account.type === (next === "cash" ? "cash" : "pos"))?.id ?? "");
  }
  const free = !!booking.correctionOf && booking.price === 0 && !extra && !selected.length;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || stale || (extra && !warehouseId) || (total <= 0 && !free)) return;
    setBusy(true);
    try {
      const result = await onConfirm(
        method,
        accountId,
        warehouseId
          ? {
              ...allocation,
              warehouseId,
              serviceMethod: separate,
              serviceAccount: (separate && serviceAccount) || undefined,
              checkoutToken: extra ? token : undefined,
              discount: Number(discount),
              expectedTotal: total,
              cart: selected.map((p) => ({ productId: p.id.split("@")[0], quantity: qty[p.id] })),
            }
          : allocation.cardAmount
            ? { ...allocation, expectedTotal: total }
            : undefined,
      );
      if (result) setError(result);
    } finally {
      setBusy(false);
    }
  }
  return (
    <BusinessFormDialog
      size="medium"
      title={translateUi(extra ? "checkout.extra" : "ui.completeTheCheckIn")}
      onClose={onClose}
    >
      <form
        onSubmit={submit}
        className="min-w-0 space-y-4 break-words text-sm [overflow-wrap:anywhere] max-sm:[&_input]:text-base max-sm:[&_select]:text-base"
      >
        <div className="rounded-xl bg-slate-50 p-3">
          <p className="font-bold">{booking.clientName}</p>
          <p className="mt-1 text-slate-500">
            {booking.service} · {booking.date} {booking.time}
          </p>
          <strong className="mt-2 block text-lg">
            {extra ? translateUi("checkout.extra") : booking.price.toFixed(2) + " ₼"}
          </strong>
        </div>
        {booking.branchId && (method === "cash" || method === "terminal") && (
          <fieldset disabled={busy} className="min-w-0 space-y-2">
            {stale && (
              <button
                className="min-h-11 text-rose-700"
                type="button"
                onClick={() => {
                  setQty({});
                  setReceived("");
                }}
              >
                {translateUi("checkout.reset")}
              </button>
            )}
            {selected.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-2"
              >
                <div className="min-w-0 break-words">
                  <b>{p.name}</b>
                  <p>{(p.price * qty[p.id]).toFixed(2)} ₼</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="size-11 rounded-xl bg-slate-100"
                    aria-label={translateUi("checkout.reduce") + " " + p.name}
                    onClick={() => update(p.id, qty[p.id] - 1)}
                  >
                    −
                  </button>
                  {qty[p.id]}
                  <button
                    className="size-11 rounded-xl bg-brand-primary disabled:opacity-40"
                    type="button"
                    aria-label={translateUi("checkout.more") + " " + p.name}
                    disabled={qty[p.id] + 1 > p.quantity}
                    onClick={() => update(p.id, qty[p.id] + 1)}
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
            <button
              className="min-h-11 w-full rounded-xl border border-dashed border-slate-300 font-bold"
              type="button"
              aria-expanded={picker}
              onClick={() => setPicker(!picker)}
            >
              {picker ? "− " : "+ "}
              {translateUi("checkout.product")}
            </button>
            {picker && (
              <div className="space-y-2">
                <input
                  type="search"
                  className="min-h-11 w-full rounded-xl border border-slate-200 px-3"
                  placeholder={translateUi("checkout.search")}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                <div className="max-h-48 overflow-y-auto">
                  {stockError ||
                    (loading
                      ? "…"
                      : visible.length
                        ? visible.map((p) => (
                            <button
                              type="button"
                              key={p.id}
                              className="flex min-h-12 w-full items-center justify-between gap-2 border-b border-slate-100 px-2 text-left hover:bg-slate-50"
                              disabled={p.quantity < 1}
                              onClick={() => {
                                update(p.id, 1);
                                setPicker(false);
                                setQuery("");
                              }}
                            >
                              <span className="min-w-0 break-words">
                                {p.name} · {p.quantity}
                              </span>
                              <b className="shrink-0">{p.price.toFixed(2)} ₼ ＋</b>
                            </button>
                          ))
                        : translateUi("checkout.empty"))}
                </div>
              </div>
            )}
            {selected.length > 0 && (
              <label className="block text-xs font-bold">
                {translateUi("checkout.discount")}
                <input
                  className="mt-1 block w-full rounded-xl border border-slate-200 p-3 text-base"
                  type="number"
                  min="0"
                  max={
                    Math.max(
                      0,
                      selected.reduce((sum, p) => sum + Math.round(p.price * 100) * qty[p.id], 0) - 1,
                    ) / 100
                  }
                  step="0.01"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                />
              </label>
            )}
          </fieldset>
        )}
        {free ? (
          <p className="rounded-xl bg-lime-50 p-3">
            {translateUi("corr.title")} · {translateUi("corr.free")}
          </p>
        ) : (
          <>
            <fieldset>
              <legend className="mb-2 font-bold">
                {selected.length
                  ? translateUi("checkout.goodsPay") +
                    " · " +
                    (total - (extra ? 0 : booking.price)).toFixed(2) +
                    " ₼"
                  : translateUi("ui.paymentMethod")}
              </legend>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(paymentLabels) as PaymentMethod[]).map((item) => (
                  <button
                    key={item}
                    type="button"
                    disabled={
                      busy || ((extra || selected.length > 0) && (item === "bonus" || item === "deposit"))
                    }
                    aria-pressed={method === item}
                    onClick={() => chooseMethod(item)}
                    className={`disabled:opacity-40 min-h-11 cursor-pointer rounded-xl border px-2 font-bold ${method === item ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white"}`}
                  >
                    {translateUi(paymentLabels[item])}
                  </button>
                ))}
              </div>
            </fieldset>
            {method === "deposit" || method === "bonus" ? (
              <p className="rounded-xl bg-slate-50 p-3 text-slate-600">
                <LocalizedText value={"ui.customerBalance"} />{" "}
                {client ? balance(client, method === "deposit" ? "deposit" : "cashback").toFixed(2) : "0.00"}{" "}
                ₼
              </p>
            ) : (
              <label className="block font-bold">
                <LocalizedText value={"ui.cashAccount"} />
                <select
                  required
                  disabled={busy}
                  value={accountId}
                  onChange={(event) => setAccountId(event.target.value)}
                  className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3"
                >
                  <option value="">{translateUi("ui.selectAnAccount")}</option>
                  {accounts
                    .filter((account) => account.type === (method === "cash" ? "cash" : "pos"))
                    .map((account) => (
                      <option key={account.id} value={account.id}>
                        {account.name}
                      </option>
                    ))}
                </select>
              </label>
            )}
            {error && (
              <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-700">
                <LocalizedText value={error} />
              </p>
            )}
            {selected.length > 0 && booking.price > 0 && !extra && (
              <div className="space-y-2 rounded-xl bg-slate-50 p-3">
                <label className="block font-bold">
                  {translateUi("checkout.servicePay")} · {booking.price.toFixed(2)} ₼
                  <select
                    className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3"
                    disabled={busy}
                    value={split || method}
                    onChange={(e) => {
                      setPortion("");
                      setSplit(e.target.value as PaymentMethod);
                      setServiceAccount("");
                      setReceived("");
                    }}
                  >
                    {(Object.keys(paymentLabels) as PaymentMethod[]).map((k) => (
                      <option key={k} value={k}>
                        {translateUi(paymentLabels[k])}
                      </option>
                    ))}
                  </select>
                </label>
                {(separate === "cash" || separate === "terminal") && (
                  <select
                    aria-label={translateUi("ui.cashAccount")}
                    className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3"
                    required
                    value={serviceAccount}
                    onChange={(e) => setServiceAccount(e.target.value)}
                  >
                    <option value="">{translateUi("ui.selectAnAccount")}</option>
                    {accounts
                      .filter((a) => a.type === (separate === "cash" ? "cash" : "pos"))
                      .map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                  </select>
                )}
                {(separate === "bonus" || separate === "deposit") && (
                  <p>
                    {translateUi("ui.customerBalance")}{" "}
                    {client
                      ? balance(client, separate === "bonus" ? "cashback" : "deposit").toFixed(2)
                      : "0.00"}{" "}
                    ₼
                  </p>
                )}
              </div>
            )}
            {allowSplit && (
              <CardSplit
                amount={portion}
                terminalId={terminal}
                terminals={accounts.filter((a) => a.type === "pos")}
                total={total}
                onChange={(v, id) => {
                  setReceived("");
                  setPortion(v);
                  setTerminal(id);
                }}
              />
            )}
            {cashDue > 0 && (
              <label className="block font-bold">
                {translateUi("checkout.received")}
                <input
                  type="number"
                  inputMode="decimal"
                  min={cashDue}
                  step="0.01"
                  disabled={busy}
                  value={received}
                  onChange={(e) => setReceived(e.target.value)}
                  placeholder={cashDue.toFixed(2)}
                  className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 px-3"
                />
                {received && change >= 0 && (
                  <span aria-live="polite">
                    {translateUi("checkout.change")} · {change.toFixed(2)} ₼
                  </span>
                )}
              </label>
            )}
          </>
        )}
        <div className="sticky bottom-0 flex flex-col-reverse gap-2 bg-white py-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="min-h-11 cursor-pointer rounded-xl bg-slate-100 px-5 font-bold"
          >
            <LocalizedText value={"ui.cancel2"} />
          </button>
          <button
            type="submit"
            disabled={busy || stale || (extra && !warehouseId) || (total <= 0 && !free)}
            className="min-h-11 cursor-pointer rounded-xl bg-brand-primary px-5 font-bold disabled:opacity-50"
          >
            {busy
              ? translateUi("ui.paymentIsBeingHeld")
              : free
                ? translateUi("corr.done")
                : translateUi("ui.confirmPayment") + " · " + total.toFixed(2) + " ₼"}
          </button>
        </div>
      </form>
    </BusinessFormDialog>
  );
}
