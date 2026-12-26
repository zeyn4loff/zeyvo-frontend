import { useCurrencySymbol } from "../finance/businessCurrency";
import EmptyState from "../../../components/common/EmptyState";
import AzPhoneInput from "../components/AzPhoneInput";
import { useState, type FormEvent } from "react";
import { Folder, Package, ShoppingBag, Plus } from "lucide-react";
import CategoryIconPicker, { type CategoryIcon } from "../components/CategoryIconPicker";
import BusinessFormDialog from "../components/BusinessFormDialog";
import {
  BusinessField,
  BusinessInput,
  BusinessTextarea,
  businessControlClass,
  businessLabelClass,
} from "../components/BusinessField";
import type { Product, ProductCategory, ProductData, Supplier } from "./products";
import OperationProductPicker from "./OperationProductPicker";
import BusinessDatePicker from "../components/BusinessDatePicker";
import { localToday } from "../components/businessDate";
import type { StockInput, StockLine, StockMode } from "./stockDocuments";
import LocalizedText from "@/features/locale/LocalizedText";
import { useCustomerText } from "@/features/locale/customerText";

const field = businessControlClass;
const actions = "flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end";
function Buttons({
  onClose,
  submitLabel = "Yadda saxla",
  cancelLabel = "Ləğv et",
  inlineOnMobile = false,
}: {
  onClose: () => void;
  submitLabel?: string;
  cancelLabel?: string;
  inlineOnMobile?: boolean;
}) {
  return (
    <div className={inlineOnMobile ? "flex items-center justify-end gap-2 pt-2" : actions}>
      <button
        type="button"
        onClick={onClose}
        className="min-h-11 cursor-pointer rounded-xl bg-slate-100 px-3 font-semibold sm:px-5"
      >
        <LocalizedText value={cancelLabel} />
      </button>
      <button
        type="submit"
        className="min-h-11 cursor-pointer rounded-xl bg-brand-primary px-3 font-semibold sm:px-5"
      >
        <LocalizedText value={submitLabel} />
      </button>
    </div>
  );
}
const number = (data: FormData, name: string) => Number(data.get(name));

function SupplierFields({ item }: { item?: Partial<Supplier> }) {
  const translateUi = useCustomerText();
  return (
    <>
      <BusinessField label={translateUi("ui.companyOrCounterpartyName")}>
        <BusinessInput name="name" required maxLength={120} autoFocus defaultValue={item?.name} />
      </BusinessField>
      <BusinessField label={translateUi("ui.contactPerson")}>
        <BusinessInput name="contact" maxLength={100} defaultValue={item?.contact} />
      </BusinessField>
      <BusinessField label={translateUi("ui.contactNumber")}>
        <AzPhoneInput name="phone" defaultValue={item?.phone} />
      </BusinessField>
      <BusinessField label={translateUi("ui.emailAddress")}>
        <BusinessInput name="email" type="email" maxLength={100} defaultValue={item?.email} />
      </BusinessField>
      <BusinessField label={translateUi("ui.vEnTaxId")}>
        <BusinessInput name="voen" inputMode="numeric" maxLength={20} defaultValue={item?.voen} />
      </BusinessField>
      <BusinessField label={translateUi("ui.legalOrDeliveryAddress")}>
        <BusinessInput name="address" maxLength={200} defaultValue={item?.address} />
      </BusinessField>
      <BusinessField label={translateUi("ui.notes")}>
        <BusinessTextarea name="note" maxLength={300} rows={2} defaultValue={item?.note} />
      </BusinessField>
    </>
  );
}

function ProductNumberStepper({
  label,
  name,
  initialValue,
}: {
  label: string;
  name: string;
  initialValue: number;
}) {
  const translateUi = useCustomerText();
  const [value, setValue] = useState(initialValue);
  return (
    <div className="min-w-0">
      <label htmlFor={`product-${name}`} className={`${businessLabelClass} mb-1.5 truncate`}>
        <LocalizedText value={label} />
      </label>
      <div className="flex h-11 items-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 transition focus-within:border-slate-900 focus-within:bg-white focus-within:ring-2 focus-within:ring-brand-primary/40">
        <button
          type="button"
          onClick={() => setValue((current) => Math.max(0, current - 1))}
          aria-label={`${label}: ${translateUi("ui.decrease")}`}
          className="flex h-full w-8 shrink-0 cursor-pointer items-center justify-center border-r border-slate-200 bg-slate-100 text-sm font-bold text-slate-700 hover:bg-slate-200"
        >
          −
        </button>
        <input
          id={`product-${name}`}
          name={name}
          type="number"
          min="0"
          step="1"
          required
          value={value}
          onChange={(event) => setValue(Math.max(0, Number(event.target.value) || 0))}
          className="h-full min-w-0 flex-1 bg-transparent px-1.5 text-center text-xs font-bold text-slate-900 outline-none"
        />
        <button
          type="button"
          onClick={() => setValue((current) => current + 1)}
          aria-label={`${label}: ${translateUi("ui.increase")}`}
          className="flex h-full w-8 shrink-0 cursor-pointer items-center justify-center border-l border-slate-200 bg-slate-100 text-sm font-bold text-slate-700 hover:bg-slate-200"
        >
          +
        </button>
      </div>
    </div>
  );
}

export function ProductDialog({
  initial,
  defaultCategoryId,
  defaultWarehouseId,
  data,
  error,
  onClose,
  onSave,
}: {
  initial?: Product;
  defaultCategoryId?: string;
  defaultWarehouseId?: string;
  data: ProductData;
  error?: string;
  onClose: () => void;
  onSave: (item: Product) => void;
}) {
  const translateUi = useCustomerText();
  const currencySign = useCurrencySymbol();
  const [kind, setKind] = useState<Product["kind"]>(initial?.kind ?? "retail");
  const categoryId = initial
    ? data.categories.some((item) => item.id === initial.categoryId)
      ? initial.categoryId
      : ""
    : (defaultCategoryId ?? data.categories[0]?.id ?? "");
  const categoryName = data.categories.find((item) => item.id === categoryId)?.name ?? "—";
  const warehouseId =
    initial?.warehouseId ??
    (data.warehouses.some((item) => item.id === defaultWarehouseId) ? defaultWarehouseId : "");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onSave({
      id: initial?.id ?? crypto.randomUUID(),
      name: String(form.get("name")).trim(),
      sku: String(form.get("sku")).trim(),
      kind,
      categoryId: String(form.get("categoryId")),
      warehouseId: String(form.get("warehouseId")),
      unit: String(form.get("unit")).trim() || "ədəd",
      cost: number(form, "cost"),
      price: kind === "internal" ? 0 : number(form, "price"),
      quantity: number(form, "quantity"),
      expiresOn: String(form.get("expiresOn") || "") || null,
      minimum: number(form, "minimum"),
      description: String(form.get("description") ?? "").trim(),
    });
  }
  return (
    <BusinessFormDialog
      size="medium"
      title={initial ? translateUi("ui.editProduct") : translateUi("ui.addNewProduct")}
      description={translateUi("ui.retailProductOrDomesticConsumptionProduct")}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-4 text-xs font-normal">
        <fieldset>
          <legend className="mb-2 font-medium text-slate-700">
            <LocalizedText value={"ui.destinationType"} />
          </legend>
          <div className="grid grid-cols-2 gap-2 sm:gap-3">
            {(
              [
                {
                  id: "retail",
                  label: "Satış üçün",
                  detail: "Pərakəndə satış",
                  icon: ShoppingBag,
                  iconTone: "bg-amber-50 text-amber-700",
                },
                {
                  id: "internal",
                  label: "Sərfiyyat",
                  detail: "Daxili istifadə",
                  icon: Package,
                  iconTone: "bg-blue-50 text-blue-600",
                },
              ] as const
            ).map(({ id, label, detail, icon: Icon, iconTone }) => (
              <label
                key={id}
                className={`flex min-w-0 cursor-pointer items-center gap-2 rounded-2xl border-2 p-2 transition sm:gap-3 sm:p-3 ${kind === id ? "border-slate-900 bg-white shadow-xs ring-2 ring-brand-primary/30" : "border-slate-200 bg-slate-50/70 hover:border-slate-300 hover:bg-white"}`}
              >
                <input
                  type="radio"
                  name="productKind"
                  value={id}
                  checked={kind === id}
                  onChange={() => setKind(id)}
                  className="sr-only"
                />
                <span
                  className={`flex size-8 shrink-0 items-center justify-center rounded-xl sm:size-9 ${iconTone}`}
                >
                  <Icon size={18} />
                </span>
                <span className="min-w-0 text-left">
                  <strong className="block text-xs text-slate-900">
                    <LocalizedText value={label} />
                  </strong>
                  <small className="block truncate text-[10px] text-slate-500">
                    <LocalizedText value={detail} />
                  </small>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <BusinessField label={translateUi("ui.productName")}>
          <BusinessInput
            name="name"
            required
            maxLength={120}
            autoFocus
            defaultValue={initial?.name}
            placeholder={translateUi("ui.eGKerastaseNutritiveShampoo250ml")}
          />
        </BusinessField>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className={businessLabelClass}>
            <LocalizedText value={initial ? "ui.categoryOptional" : "ui.category4"} />
            {initial ? (
              <select name="categoryId" defaultValue={categoryId} className={field}>
                <option value="">{translateUi("ui.uncategorized")}</option>
                {data.categories.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            ) : (
              <>
                <input type="hidden" name="categoryId" value={categoryId} />
                <div className="mt-1.5 flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-slate-100 px-3.5 font-semibold text-slate-800">
                  <Folder size={16} className="shrink-0 text-amber-600" />
                  <span className="truncate">{categoryName}</span>
                </div>
              </>
            )}
          </div>
          <BusinessField label={translateUi("ui.skuBarcode")}>
            <BusinessInput
              name="sku"
              maxLength={40}
              defaultValue={initial?.sku}
              placeholder={translateUi("ui.eGKrt01Or47600123")}
              className="tabular-nums"
            />
          </BusinessField>
        </div>
        <label className={businessLabelClass}>
          <LocalizedText value={"ui.warehouse2"} />
          <select
            name={initial ? undefined : "warehouseId"}
            required={!initial}
            disabled={Boolean(initial)}
            defaultValue={warehouseId}
            className={`${field} disabled:cursor-not-allowed disabled:bg-slate-100`}
          >
            <option value="" disabled>
              {translateUi("ui.choose")}
            </option>
            {data.warehouses.map((warehouse) => (
              <option key={warehouse.id} value={warehouse.id}>
                {warehouse.name}
              </option>
            ))}
          </select>
        </label>
        {!data.warehouses.length && (
          <p className="text-[11px] text-amber-700">
            <LocalizedText value={"ui.createAWarehouseBeforeAddingAProduct"} />
          </p>
        )}
        {initial && <input type="hidden" name="warehouseId" value={initial.warehouseId} />}
        {initial && (
          <p className="text-[11px] text-slate-500">
            <LocalizedText value={"ui.toMoveTheProductToAnotherWarehouse"} />
          </p>
        )}
        <div>
          <div className="grid gap-3 rounded-2xl border border-slate-100 bg-slate-50/80 p-3 sm:grid-cols-2">
            <label className={businessLabelClass}>
              <LocalizedText value={"ui.costPurchasePrice"} /> {currencySign})
              <span className="relative block">
                <input
                  name="cost"
                  type="number"
                  min="0"
                  step="0.01"
                  defaultValue={initial?.cost}
                  placeholder="0.00"
                  className={`${field} min-h-10 appearance-none bg-white pr-8 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`}
                />
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center font-bold text-slate-400">
                  {currencySign}
                </span>
              </span>
            </label>
            {kind === "retail" && (
              <label className={businessLabelClass}>
                <LocalizedText value={"ui.sellingPrice"} />
                {currencySign})
                <span className="relative block">
                  <input
                    name="price"
                    type="number"
                    min="0"
                    step="0.01"
                    defaultValue={initial?.price}
                    placeholder="0.00"
                    className={`${field} min-h-10 appearance-none bg-white pr-8 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`}
                  />
                  <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center font-bold text-slate-400">
                    {currencySign}
                  </span>
                </span>
              </label>
            )}
          </div>
          {kind === "internal" && (
            <p className="mt-2 rounded-xl border border-blue-100 bg-blue-50/70 px-3.5 py-2.5 text-[11px] text-blue-700">
              <LocalizedText value={"ui.onlyTheCostPurchaseValueIsRecorded"} />
            </p>
          )}
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <ProductNumberStepper
            label={translateUi("ui.availableStockQuantity")}
            name="quantity"
            initialValue={initial?.quantity ?? 0}
          />
          <label className={businessLabelClass}>
            <LocalizedText value={"ui.unitOfMeasurement"} />
            <select name="unit" defaultValue={initial?.unit ?? "ədəd"} className={`${field} font-semibold`}>
              {["ədəd", "ml", "litr", "qram", "qutu", "dəst"].map((unit) => (
                <option key={unit} value={unit}>
                  {translateUi(unit)}
                </option>
              ))}
            </select>
          </label>
          <ProductNumberStepper
            label={translateUi("ui.criticalLimitNotification")}
            name="minimum"
            initialValue={initial?.minimum ?? 3}
          />
        </div>
        {!initial && (
          <p className="text-[11px] text-slate-500">
            <LocalizedText value={"ui.forGoodsFromASupplierLeaveStock"} />
          </p>
        )}
        <BusinessField label={translateUi("ops.expiry")}>
          <BusinessInput
            type="date"
            name="expiresOn"
            defaultValue={initial?.expiresOn ?? ""}
            className="min-w-0 max-w-full"
          />
        </BusinessField>
        {initial?.priceHistory?.length ? (
          <details className="rounded-xl bg-slate-50 p-3 text-sm">
            <summary className="cursor-pointer font-bold">
              {translateUi("ops.history")} · {initial.priceHistory.length}
            </summary>
            <div className="max-h-48 overflow-auto">
              {initial.priceHistory.map((h, i) => (
                <div key={i} className="border-b py-2 break-words">
                  <b>{h.date}</b>
                  <div>
                    {translateUi("ops.buy")} {h.cost} → {h.newCost}
                  </div>
                  <div>
                    {translateUi("ops.sell")} {h.price} → {h.newPrice}
                  </div>
                </div>
              ))}
            </div>
          </details>
        ) : null}
        <BusinessField label={translateUi("ui.descriptionOrNotes")}>
          <BusinessTextarea
            name="description"
            maxLength={500}
            rows={3}
            defaultValue={initial?.description}
            placeholder={translateUi("ui.instructionsForUseIngredientsSupplierOrOther")}
          />
        </BusinessField>
        {error && (
          <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-700">
            <LocalizedText value={error} />
          </p>
        )}
        <Buttons
          onClose={onClose}
          cancelLabel={translateUi("ui.cancel")}
          inlineOnMobile
          submitLabel={initial ? translateUi("ui.saveChanges") : translateUi("ui.addProduct3")}
        />
      </form>
    </BusinessFormDialog>
  );
}
export function SimpleDialog({
  kind,
  initial,
  error,
  onClose,
  onSave,
}: {
  kind: "category" | "supplier";
  initial?: ProductCategory | Supplier;
  error?: string;
  onClose: () => void;
  onSave: (item: ProductCategory | Supplier) => void;
}) {
  const translateUi = useCustomerText();
  const [categoryIcon, setCategoryIcon] = useState<CategoryIcon>(
    initial && "icon" in initial ? (String(initial.icon) as CategoryIcon) : "package",
  );
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const id = initial?.id ?? crypto.randomUUID();
    const name = String(form.get("name")).trim();
    if (!name) return;
    if (kind === "category")
      onSave({ id, name, icon: categoryIcon, description: String(form.get("description") ?? "").trim() });
    if (kind === "supplier")
      onSave({
        id,
        name,
        phone: String(form.get("phone")).trim(),
        email: String(form.get("email")).trim(),
        note: String(form.get("note")).trim(),
        contact: String(form.get("contact") ?? "").trim(),
        voen: String(form.get("voen") ?? "").trim(),
        address: String(form.get("address") ?? "").trim(),
      });
  }
  const item = initial as Partial<Supplier> | undefined;
  if (kind === "supplier") {
    return (
      <BusinessFormDialog
        size="medium"
        title={initial ? translateUi("ui.editSupplier") : translateUi("ui.addSupplier")}
        description={translateUi("ui.partnerCompanyOrCounterpartyInformation")}
        error={error}
        onClose={onClose}
      >
        <form onSubmit={submit} className="space-y-3.5">
          <SupplierFields item={item} />
          <Buttons onClose={onClose} submitLabel={translateUi("ui.saveSupplier")} />
        </form>
      </BusinessFormDialog>
    );
  }
  return (
    <BusinessFormDialog
      size="medium"
      title={initial ? translateUi("ui.editCategory") : translateUi("ui.newCategory")}
      error={error}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-3 text-sm">
        <label className={businessLabelClass}>
          <LocalizedText value={"ui.name"} />
          <input
            name="name"
            required
            maxLength={120}
            autoFocus
            defaultValue={initial?.name}
            className={field}
          />
        </label>
        <CategoryIconPicker
          value={categoryIcon}
          onChange={setCategoryIcon}
          options={[
            "package",
            "folder",
            "scissors",
            "spa",
            "nail",
            "medical",
            "dental",
            "wrench",
            "car",
            "sparkles",
            "tag",
            "paw",
          ]}
        />
        <label className={businessLabelClass}>
          <LocalizedText value={"ui.description2"} />
          <textarea
            name="description"
            maxLength={300}
            rows={3}
            defaultValue={initial && "description" in initial ? String(initial.description ?? "") : ""}
            className={`${field} py-3`}
          />
        </label>
        <Buttons onClose={onClose} />
      </form>
    </BusinessFormDialog>
  );
}
export function StockDialog({
  data,
  mode: initialMode,
  defaultSupplierId = "",
  defaultWarehouseId = "",
  error,
  onClose,
  onSave,
  onCreateSupplier,
}: {
  data: ProductData;
  mode: Exclude<StockMode, "inventory">;
  defaultSupplierId?: string;
  defaultWarehouseId?: string;
  error?: string;
  onClose: () => void;
  onSave: (input: StockInput) => void;
  onCreateSupplier: (supplier: Supplier) => string | false | Promise<string | false>;
}) {
  const translateUi = useCustomerText();
  const [mode, setMode] = useState<Exclude<StockMode, "inventory">>(initialMode);
  const [warehouseId, setWarehouseId] = useState(defaultWarehouseId || data.warehouses[0]?.id || "");
  const [lines, setLines] = useState<StockLine[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [supplierOpen, setSupplierOpen] = useState(false);
  const [supplierError, setSupplierError] = useState("");
  const [supplierId, setSupplierId] = useState(defaultSupplierId);
  const [date, setDate] = useState(localToday);
  const available = data.products.filter((product) => product.warehouseId === warehouseId);
  function patch(index: number, value: Partial<StockLine>) {
    setLines((current) =>
      current.map((item, position) => (position === index ? { ...item, ...value } : item)),
    );
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const note = String(form.get("note") ?? "").trim();
    const reason = mode === "writeoff" ? String(form.get("writeoffReason") ?? "").trim() : "";
    onSave({
      lines,
      mode,
      warehouseId,
      destinationWarehouseId: String(form.get("destinationWarehouseId") ?? ""),
      supplierId: mode === "receipt" ? supplierId : "",
      date,
      responsible: "",
      note: reason ? [reason, note].filter(Boolean).join(" · ") : note,
    });
  }
  return (
    <BusinessFormDialog
      size="stock"
      title={translateUi("ui.newWarehouseOperation")}
      description={translateUi("ui.depositWithdrawalOrTransfer")}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-4 text-sm">
        <fieldset>
          <legend className="mb-2 font-medium text-slate-700">
            <LocalizedText value={"ui.transactionType2"} />
          </legend>
          <div className="grid grid-cols-3 gap-2.5">
            {(
              [
                { id: "receipt", label: "Mədaxil", detail: "Gələn mal", color: "text-emerald-700" },
                { id: "writeoff", label: "Məxaric", detail: "Silinmə", color: "text-rose-700" },
                { id: "transfer", label: "Yerdəyişmə", detail: "Transfer", color: "text-blue-700" },
              ] as const
            ).map((option) => (
              <label
                key={option.id}
                className={`flex min-w-0 cursor-pointer flex-col items-center gap-1 rounded-xl border-2 p-2.5 text-center transition ${mode === option.id ? "border-slate-900 bg-white ring-2 ring-brand-primary/30" : "border-slate-200 bg-slate-50 hover:bg-white"}`}
              >
                <input
                  type="radio"
                  name="mode"
                  value={option.id}
                  checked={mode === option.id}
                  onChange={() => setMode(option.id)}
                  className="sr-only"
                />
                <strong className={`block break-words text-xs ${option.color}`}>
                  <LocalizedText value={option.label} />
                </strong>
                <small className="text-[10px] text-slate-400">
                  <LocalizedText value={option.detail} />
                </small>
              </label>
            ))}
          </div>
        </fieldset>
        {mode === "receipt" && (
          <div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="stock-supplier" className={businessLabelClass}>
                <LocalizedText value={"ui.supplierCounterparty"} />
              </label>
              <button
                type="button"
                onClick={() => setSupplierOpen(true)}
                className="flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-amber-700 hover:underline"
              >
                <Plus size={13} />
                <LocalizedText value={"ui.newSupplier"} />
              </button>
            </div>
            <select
              id="stock-supplier"
              name="supplierId"
              value={supplierId}
              onChange={(event) => setSupplierId(event.target.value)}
              className={field}
            >
              <option value="">{translateUi("ui.notSelected")}</option>
              {data.suppliers.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                  {item.phone ? ` (${item.phone})` : ""}
                </option>
              ))}
            </select>
          </div>
        )}
        {mode === "transfer" && (
          <label className={businessLabelClass}>
            <LocalizedText value={"ui.destinationStorageOrCabinet"} />
            <select name="destinationWarehouseId" required defaultValue="" className={field}>
              <option value="" disabled>
                {translateUi("ui.choose")}
              </option>
              {data.warehouses
                .filter((item) => item.id !== warehouseId)
                .map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
            </select>
          </label>
        )}
        {mode === "writeoff" && (
          <label className={businessLabelClass}>
            <LocalizedText value={"ui.reasonForDeletion"} />
            <select name="writeoffReason" className={field}>
              <option value="Daxili ehtiyaclar üçün silinmə">
                {translateUi("ui.deletionForInternalNeeds")}
              </option>
              <option value="Zay olma">{translateUi("ui.damage")}</option>
              <option value="İstifadə müddəti bitib">{translateUi("ui.theValidityPeriodHasExpired")}</option>
            </select>
          </label>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className={businessLabelClass}>
            <LocalizedText value={"ui.date2"} />
            <BusinessDatePicker value={date} onChange={setDate} label={translateUi("ui.transactionDate")} />
          </div>
          <label className={businessLabelClass}>
            <LocalizedText value={"ui.noteOrDocumentNo"} />
            <input
              name="note"
              maxLength={300}
              placeholder={translateUi("ui.eGInvoiceNo104OrDelivery")}
              className={field}
            />
          </label>
        </div>
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <strong className="block text-xs">
                <LocalizedText value={"ui.productsIncludedInTheDocument"} />
              </strong>
              <span className="text-[11px] text-slate-400">
                <LocalizedText value={"ui.specifyTheProductsAndQuantitiesForThe"} />
              </span>
            </div>
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="flex min-h-9 cursor-pointer items-center gap-1 rounded-xl bg-brand-primary px-3 text-xs font-bold"
            >
              <Plus size={15} /> <LocalizedText value={"ui.addProduct2"} />
            </button>
          </div>
          {lines.length ? (
            lines.map((line, index) => {
              const product = available.find((item) => item.id === line.productId);
              return (
                <div key={line.productId} className="rounded-2xl border border-slate-200 p-3 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <strong className="block">{product?.name}</strong>
                      <span className="text-slate-400">
                        <LocalizedText value={"ui.balance5"} /> {product?.quantity ?? 0} {product?.unit}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setLines((current) => current.filter((item) => item.productId !== line.productId))
                      }
                      className="cursor-pointer text-rose-600"
                    >
                      <LocalizedText value={"ui.delete2"} />
                    </button>
                  </div>
                  <label className="mt-2 flex items-center gap-2 border-t border-slate-100 pt-2">
                    <LocalizedText value={"ui.quantity2"} />
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={line.amount}
                      onChange={(event) => patch(index, { amount: Number(event.target.value) })}
                      className="h-9 w-20 rounded-lg border border-slate-200 px-2 text-center font-semibold"
                    />
                    {product?.unit}
                  </label>
                </div>
              );
            })
          ) : (
            <EmptyState
              title={translateUi("ui.noProductsAddedYet")}
              description={translateUi("ui.openProductSelectionToAddItemsTo")}
              icon={Package}
              compact
              actionLabel={translateUi("ui.selectProduct")}
              onAction={() => setPickerOpen(true)}
            />
          )}
        </div>
        {error && (
          <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-700">
            <LocalizedText value={error} />
          </p>
        )}
        <div className={actions}>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 cursor-pointer rounded-xl bg-slate-100 px-5 font-semibold"
          >
            <LocalizedText value={"ui.cancel"} />
          </button>
          <button
            type="submit"
            className="min-h-11 cursor-pointer rounded-xl bg-brand-primary px-5 font-bold"
          >
            <LocalizedText value={"ui.confirmTheTransaction"} />
          </button>
        </div>
      </form>
      {pickerOpen && (
        <OperationProductPicker
          data={data}
          warehouseId={warehouseId}
          lines={lines}
          onClose={() => setPickerOpen(false)}
          onApply={(id, items) => {
            setWarehouseId(id);
            setLines(items);
            setPickerOpen(false);
          }}
        />
      )}
      {supplierOpen && (
        <BusinessFormDialog
          size="medium"
          title={translateUi("ui.addSupplier")}
          description={translateUi("ui.partnerCompanyOrCounterpartyInformation")}
          error={supplierError}
          onClose={() => {
            setSupplierOpen(false);
            setSupplierError("");
          }}
        >
          <form
            onSubmit={async (event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              const supplier: Supplier = {
                id: crypto.randomUUID(),
                name: String(form.get("name") ?? "").trim(),
                contact: String(form.get("contact") ?? "").trim(),
                phone: String(form.get("phone") ?? "").trim(),
                email: String(form.get("email") ?? "").trim(),
                voen: String(form.get("voen") ?? "").trim(),
                address: String(form.get("address") ?? "").trim(),
                note: String(form.get("note") ?? "").trim(),
              };
              if (!supplier.name) return;
              const savedId = await onCreateSupplier(supplier);
              if (!savedId) {
                setSupplierError("Məlumat saxlanmadı.");
                return;
              }
              setSupplierError("");
              setSupplierId(savedId);
              setSupplierOpen(false);
            }}
            className="space-y-3.5"
          >
            <SupplierFields />
            <Buttons
              onClose={() => {
                setSupplierOpen(false);
                setSupplierError("");
              }}
              submitLabel={translateUi("ui.saveSupplier")}
            />
          </form>
        </BusinessFormDialog>
      )}
    </BusinessFormDialog>
  );
}
