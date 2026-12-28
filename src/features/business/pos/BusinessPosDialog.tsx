import CardSplit from "./CardSplit";
import SaleHistory from "./SaleHistory";
import ModalCloseButton from "@/components/common/ModalCloseButton";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { Minus, Plus, ShoppingCart } from "lucide-react";
import type { BusinessSession } from "../auth/businessSession";
import usePosCheckout from "./usePosCheckout";
import { balance } from "../clients/clients";
import { useCurrencySymbol, useFormatMoney } from "../finance/businessCurrency";
import { paymentLabels, type PaymentMethod } from "./pos";
import { field, label } from "./posUi";
import PosReceipt from "./PosReceipt";
import PosProductPicker from "./PosProductPicker";
import LocalizedText from "@/features/locale/LocalizedText";
import { useCustomerText } from "@/features/locale/customerText";

export default function BusinessPosDialog({
  session,
  onClose,
}: {
  session: BusinessSession;
  onClose: () => void;
}) {
  const translateUi = useCustomerText();
  const formatMoney = useFormatMoney();
  const currencySign = useCurrencySymbol();
  const {
    portion,
    setPortion,
    terminal,
    setTerminal,
    terminals,
    activeContext,
    branchId,
    products,
    clients,
    addingClient,
    setAddingClient,
    clientName,
    setClientName,
    clientPhone,
    setClientPhone,
    cart,
    mobilePane,
    setMobilePane,
    query,
    setQuery,
    category,
    setCategory,
    clientId,
    setClientId,
    method,
    accountId,
    setAccountId,
    discountType,
    setDiscountType,
    discountValue,
    setDiscountValue,
    promoCode,
    setPromoCode,
    promoError,
    error,
    receipt,
    busy,
    shiftMissing,
    checkoutDataReady,
    recentSale,
    branchStores,
    storeId,
    selectWarehouse,
    sellable,
    visible,
    subtotal,
    totals,
    balanceMethod,
    accounts,
    client,
    changeQuantity,
    changeMethod,
    addClient,
    submit,
    newSale,
  } = usePosCheckout(session, onClose);
  return (
    <DialogPrimitive.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className="fixed inset-0 z-[80] bg-slate-950/65 backdrop-blur-sm" />
        <DialogPrimitive.Popup
          aria-label={translateUi("ui.posSale")}
          className="pos-dialog fixed inset-x-0 bottom-0 z-[81] flex h-[min(94dvh,940px)] w-full max-w-6xl flex-col overflow-hidden rounded-t-[24px] bg-[#f6f7f9] shadow-2xl outline-none sm:inset-x-auto sm:bottom-auto sm:top-1/2 sm:left-1/2 sm:h-[min(92dvh,940px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[28px]"
        >
          <header className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 bg-white px-4 py-2 sm:py-4 sm:px-6">
            <div>
              <DialogPrimitive.Title className="text-base leading-tight font-bold sm:text-2xl">
                <LocalizedText value={"ui.pointOfSalePos"} />
              </DialogPrimitive.Title>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                {activeContext?.branchName ?? translateUi("ui.branchNotSelected")}{" "}
                <span className="hidden sm:inline">
                  <LocalizedText value={"ui.productSalesAndReceipt"} />
                </span>
              </p>
            </div>
            <ModalCloseButton onClick={onClose} />
          </header>
          {receipt ? (
            <div className="min-h-0 flex-1 overflow-y-auto">
              <PosReceipt sale={receipt} onNewSale={newSale} />
            </div>
          ) : (
            <>
              <p className="hidden sm:block shrink-0 bg-slate-100 px-4 py-2 text-xs text-slate-600 sm:px-6">
                <LocalizedText value={"ui.theSalesReceiptStockBalanceAndPayment"} />
              </p>
              <div
                className="grid shrink-0 grid-cols-2 gap-2 border-b border-slate-200 bg-white px-4 py-2 lg:hidden"
                aria-label={translateUi("ui.posSections")}
              >
                <button
                  type="button"
                  aria-pressed={mobilePane === "products"}
                  onClick={() => setMobilePane("products")}
                  className={`min-h-11 cursor-pointer rounded-xl text-sm font-bold ${mobilePane === "products" ? "bg-slate-900 text-white" : "bg-slate-100"}`}
                >
                  <LocalizedText value={"ui.products"} />
                </button>
                <button
                  type="button"
                  aria-pressed={mobilePane === "cart"}
                  onClick={() => setMobilePane("cart")}
                  className={`min-h-11 cursor-pointer rounded-xl text-sm font-bold ${mobilePane === "cart" ? "bg-slate-900 text-white" : "bg-slate-100"}`}
                >
                  <LocalizedText value={"ui.cart"} />
                  {cart.reduce((sum, item) => item.quantity + sum, 0)})
                </button>
              </div>
              <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] overflow-y-auto lg:grid-cols-[minmax(0,1fr)_minmax(320px,380px)] lg:overflow-hidden">
                <div
                  className={
                    mobilePane === "products" ? "min-h-0 min-w-0 lg:block" : "hidden min-w-0 lg:block"
                  }
                >
                  {branchStores.length > 1 && (
                    <label className="block px-4 pt-3 text-xs font-semibold">
                      {translateUi("ui.inventoryWarehouse")}
                      <select
                        className={field + " mt-1 w-full"}
                        value={storeId || ""}
                        disabled={cart.length > 0}
                        onChange={(e) => {
                          selectWarehouse(e.target.value);
                          setCategory("all");
                          setQuery("");
                        }}
                      >
                        <option value="">{translateUi("pos.allStores")}</option>
                        {branchStores.map((w) => (
                          <option value={w.id} key={w.id}>
                            {w.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  {shiftMissing && (
                    <p role="status" className="mx-4 mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-950">
                      {translateUi("pos.openFirst")}
                    </p>
                  )}
                  <PosProductPicker
                    products={products}
                    sellable={sellable}
                    visible={visible}
                    cart={cart}
                    query={query}
                    onQuery={setQuery}
                    onCategory={setCategory}
                    category={category}
                    onQuantity={changeQuantity}
                  />
                </div>
                <div
                  className={`${mobilePane === "cart" ? "flex" : "hidden"} min-w-0 flex-col border-t border-slate-200 bg-white lg:flex lg:min-h-0 lg:border-l lg:border-t-0`}
                >
                  <div className="space-y-4 p-4 sm:p-6 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
                    <div className="flex items-center gap-2">
                      <ShoppingCart size={19} />
                      <h3 className="font-bold">
                        <LocalizedText value={"ui.basket"} />
                      </h3>
                      <span className="rounded-full bg-slate-100 px-2 text-xs">
                        {cart.reduce((sum, item) => sum + item.quantity, 0)}
                      </span>
                    </div>
                    {cart.length ? (
                      <div className="space-y-2">
                        {cart.map((item) => {
                          const product = products.products.find(
                            (candidate) => candidate.id === item.productId,
                          );
                          if (!product) return null;
                          return (
                            <div key={item.productId} className="rounded-xl border border-slate-200 p-3">
                              <p className="text-sm font-semibold">{product.name}</p>
                              <div className="mt-2 flex items-center justify-between gap-2">
                                <span className="text-xs text-slate-500">
                                  {formatMoney(product.price)} / {product.unit}
                                </span>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    aria-label={`${product.name} ${translateUi("ui.decrease")}`}
                                    onClick={() => changeQuantity(product.id, -1)}
                                    className="flex size-11 sm:size-8 cursor-pointer items-center justify-center rounded-lg bg-slate-100"
                                  >
                                    <Minus size={15} />
                                  </button>
                                  <span className="w-6 text-center text-sm font-bold">{item.quantity}</span>
                                  <button
                                    type="button"
                                    aria-label={`${product.name} ${translateUi("ui.increase")}`}
                                    onClick={() => changeQuantity(product.id, 1)}
                                    disabled={item.quantity >= product.quantity}
                                    className="flex size-11 sm:size-8 cursor-pointer items-center justify-center rounded-lg bg-slate-100 disabled:opacity-40"
                                  >
                                    <Plus size={15} />
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="rounded-xl bg-slate-50 p-4 text-center text-sm text-slate-500">
                        <LocalizedText value={"ui.selectAProduct2"} />
                      </p>
                    )}
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
                      <div>
                        <div className="mb-1.5 flex items-center justify-between">
                          <label htmlFor="pos-client" className="text-xs font-bold text-slate-600">
                            <LocalizedText value={"ui.customer"} />
                          </label>
                          <button
                            type="button"
                            onClick={() => setAddingClient((value) => !value)}
                            className="cursor-pointer text-xs font-bold text-amber-700"
                          >
                            {addingClient ? translateUi("ui.cancel") : translateUi("ui.newCustomer")}
                          </button>
                        </div>
                        <select
                          id="pos-client"
                          value={clientId}
                          onChange={(event) => setClientId(event.target.value)}
                          className={field}
                        >
                          <option value="">{translateUi("ui.anonymousBuyer")}</option>
                          {clients.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name} · {item.phone}
                            </option>
                          ))}
                        </select>
                        {addingClient && (
                          <div className="mt-2 space-y-2 rounded-xl bg-slate-50 p-3">
                            <input
                              aria-label={translateUi("ui.theNameOfTheNewCustomer")}
                              value={clientName}
                              onChange={(event) => setClientName(event.target.value)}
                              className={field}
                              placeholder={translateUi("ui.firstAndLastName")}
                            />
                            <input
                              aria-label={translateUi("ui.newCustomerSPhone")}
                              value={clientPhone}
                              onChange={(event) => setClientPhone(event.target.value)}
                              className={field}
                              inputMode="tel"
                              placeholder="(50) 000-00-00"
                            />
                            <button
                              type="button"
                              onClick={addClient}
                              className="min-h-10 w-full cursor-pointer rounded-xl bg-[#101114] text-xs font-bold text-white"
                            >
                              <LocalizedText value={"ui.addCustomer"} />
                            </button>
                          </div>
                        )}
                      </div>
                      <div>
                        <span className={label}>
                          <LocalizedText value={"ui.seller"} />
                        </span>
                        <div className={`${field} flex items-center`}>{session.ownerName}</div>
                      </div>
                    </div>
                    <div>
                      <span className={label}>
                        <LocalizedText value={"ui.discount"} />
                      </span>
                      <div className="flex gap-2">
                        <select
                          aria-label={translateUi("ui.discountType")}
                          value={discountType}
                          onChange={(event) => {
                            setDiscountType(event.target.value as "percent" | "fixed");
                            setDiscountValue("");
                          }}
                          className={`${field} max-w-32`}
                        >
                          <option value="percent">%</option>
                          <option value="fixed">{currencySign}</option>
                        </select>
                        <input
                          aria-label={translateUi("ui.discountAmount")}
                          type="number"
                          inputMode="decimal"
                          min="0"
                          max={discountType === "percent" ? 100 : undefined}
                          step="0.01"
                          value={discountValue}
                          onChange={(event) => setDiscountValue(event.target.value)}
                          className={field}
                          placeholder="0"
                        />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="pos-promo" className={label}>
                        <LocalizedText value={"ui.promoCode2"} />
                      </label>
                      <input
                        id="pos-promo"
                        value={promoCode}
                        onChange={(event) => setPromoCode(event.target.value.toLocaleUpperCase("az-AZ"))}
                        className={field}
                        placeholder={translateUi("ui.enterCode")}
                        autoCapitalize="characters"
                      />
                      {promoError && <p className="mt-1 text-xs text-red-600">{translateUi(promoError)}</p>}
                    </div>
                    <div>
                      <span className={label}>
                        <LocalizedText value={"ui.paymentMethod"} />
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        {(Object.keys(paymentLabels) as PaymentMethod[])
                          .filter((item) => item === "cash" || item === "terminal")
                          .map((item) => (
                            <button
                              key={item}
                              type="button"
                              onClick={() => changeMethod(item)}
                              aria-pressed={method === item}
                              className={`min-h-10 cursor-pointer rounded-xl border px-2 text-xs font-bold ${method === item ? "border-[#101114] bg-[#101114] text-white" : "border-slate-200 bg-white"}`}
                            >
                              {translateUi(paymentLabels[item])}
                            </button>
                          ))}
                      </div>
                    </div>
                    {balanceMethod ? (
                      <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                        <LocalizedText value={"ui.currentBalance2"} />{" "}
                        {client
                          ? formatMoney(balance(client, method === "deposit" ? "deposit" : "cashback"))
                          : translateUi("ui.selectAClient")}
                      </p>
                    ) : (
                      <div>
                        <label htmlFor="pos-account" className={label}>
                          <LocalizedText value={"ui.cashAccount"} />
                        </label>
                        <select
                          id="pos-account"
                          value={accountId}
                          onChange={(event) => setAccountId(event.target.value)}
                          className={field}
                        >
                          <option value="">{translateUi("ui.selectAnAccount")}</option>
                          {accounts.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                    {method === "cash" && (
                      <CardSplit
                        amount={portion}
                        terminalId={terminal}
                        terminals={terminals}
                        total={totals.total}
                        onChange={(v, id) => {
                          setPortion(v);
                          setTerminal(id);
                        }}
                      />
                    )}
                    {activeContext?.businessId && branchId && (
                      <SaleHistory key={branchId} businessId={activeContext.businessId} branchId={branchId} />
                    )}{" "}
                    {recentSale && (
                      <p className="text-xs text-slate-500">
                        <LocalizedText value={"ui.lastSale"} /> {recentSale.number}
                      </p>
                    )}
                  </div>
                  <div className="sticky bottom-0 border-t max-sm:pb-[max(12px,env(safe-area-inset-bottom))] border-slate-200 bg-white p-4 shadow-[0_-8px_24px_rgba(0,0,0,.06)] sm:p-6">
                    <div className="mb-1 flex justify-between text-sm">
                      <span>
                        <LocalizedText value={"ui.subtotal2"} />
                      </span>
                      <span>{formatMoney(subtotal)}</span>
                    </div>
                    {totals.discount > 0 && (
                      <div className="mb-1 flex justify-between text-sm">
                        <span>
                          <LocalizedText value={"ui.discount"} />
                        </span>
                        <span>-{formatMoney(totals.discount)}</span>
                      </div>
                    )}
                    <div className="mb-3 flex justify-between text-lg font-black">
                      <span>
                        <LocalizedText value={"ui.total2"} />
                      </span>
                      <span>{formatMoney(totals.total)}</span>
                    </div>
                    {error && (
                      <p role="alert" className="mb-3 text-xs font-semibold text-red-600">
                        <LocalizedText value={error} />
                      </p>
                    )}
                    <button
                      type="button"
                      disabled={
                        busy ||
                        shiftMissing ||
                        !checkoutDataReady ||
                        !cart.length ||
                        (!!portion && (!(Number(portion) > 0 && Number(portion) < totals.total) || !terminal))
                      }
                      onClick={submit}
                      className="min-h-12 w-full cursor-pointer rounded-xl bg-brand-primary px-4 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {checkoutDataReady
                        ? translateUi("ui.completeThePayment")
                        : translateUi("ui.loadingCheckoutInfo")}
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
