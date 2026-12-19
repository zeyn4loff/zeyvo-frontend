import { useCurrencySymbol } from "../finance/businessCurrency";
import { useState, type FormEvent, type ReactNode } from "react";
import { CreditCard, Percent, Search } from "lucide-react";
import BusinessEntryDialog from "../components/BusinessEntryDialog";
import type { GiftCard, LoyaltyRule, LoyaltyTab, Subscription } from "./loyalty";
import LocalizedText from "@/features/locale/LocalizedText";
import { useCustomerText } from "@/features/locale/customerText";

type Entry = LoyaltyRule | GiftCard | Subscription;
type Service = { id: string; name: string; categoryId?: string };
type ServiceCategory = { id: string; name: string };
const field =
  "mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-900 outline-none focus:border-black focus:bg-white";
const label = "block text-xs font-bold text-slate-700";
const colors = [
  { id: "amber", name: "Kəhrəba", cls: "from-amber-500 to-amber-700" },
  { id: "purple", name: "Bənövşəyi", cls: "from-purple-700 to-indigo-900" },
  { id: "emerald", name: "Zümrüd", cls: "from-emerald-600 to-teal-800" },
  { id: "rose", name: "Çəhrayı", cls: "from-rose-500 to-pink-700" },
  { id: "slate", name: "Qrafit", cls: "from-slate-700 to-slate-900" },
];
function initial(tab: LoyaltyTab): Entry {
  const id = crypto.randomUUID();
  if (tab === "cards_cashback")
    return {
      id,
      name: "",
      type: "discount",
      percent: 10,
      target: "all",
      status: "active",
      minAmount: 0,
      durationDays: 30,
      color: "amber",
    };
  if (tab === "gift_cards")
    return {
      id,
      name: "",
      type: "general",
      nominal: 50,
      salePrice: 50,
      serviceName: "",
      serviceIds: [],
      durationDays: 90,
      usageLimit: 0,
      allowPartial: true,
      color: "amber",
      availableForSale: true,
      status: "active",
    };
  return {
    id,
    name: "",
    visitsCount: 5,
    price: 80,
    validityDays: 90,
    serviceNames: "",
    serviceIds: [],
    onlyAssignedServices: true,
    rollover: true,
    color: "purple",
    availableForSale: true,
    availableOnline: true,
    soldCount: 0,
    status: "active",
  };
}
function Quick({
  values,
  suffix = "",
  onPick,
  zeroLabel,
}: {
  values: number[];
  suffix?: string;
  onPick: (value: number) => void;
  zeroLabel?: string;
}) {
  return (
    <div className="mt-1.5 flex flex-wrap gap-1.5">
      {values.map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onPick(n)}
          className="cursor-pointer rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 hover:border-slate-400"
        >
          {n === 0 && zeroLabel ? zeroLabel : `${n} ${suffix}`}
        </button>
      ))}
    </div>
  );
}
function GiftNumberField({
  id,
  title,
  hint,
  value,
  onChange,
  suffix,
  step,
  min,
  quick,
  zeroLabel,
}: {
  id: string;
  title: string;
  hint?: string;
  value: number;
  onChange: (value: number) => void;
  suffix?: string;
  step: string;
  min: number;
  quick?: number[];
  zeroLabel?: string;
}) {
  const translateUi = useCustomerText();
  const currencySign = useCurrencySymbol();
  return (
    <div className="min-w-0">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className={label}>
          <LocalizedText value={title} />
        </label>
        {hint && (
          <span className="text-[10px] text-slate-400">
            <LocalizedText value={hint} />
          </span>
        )}
      </div>
      <div className="relative">
        <input
          id={id}
          className={`${field} ${suffix ? "pr-8" : ""}`}
          type="number"
          min={min}
          step={step}
          value={value}
          onChange={(event) => onChange(Number(event.target.value))}
          required
        />
        {suffix && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-3 top-3 text-xs font-bold text-slate-400"
          >
            {suffix}
          </span>
        )}
      </div>
      {quick && (
        <Quick
          values={quick}
          suffix={suffix === `${currencySign}` ? `${currencySign}` : translateUi("ui.day")}
          zeroLabel={zeroLabel}
          onPick={onChange}
        />
      )}
    </div>
  );
}
function Toggle({
  title,
  description,
  checked,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/50 p-3.5">
      <span className="min-w-0 pr-2">
        <strong className="block text-xs text-slate-800">
          <LocalizedText value={title} />
        </strong>
        <span className="mt-0.5 block text-[11px] leading-snug text-slate-500">
          <LocalizedText value={description} />
        </span>
      </span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className="h-6 w-11 rounded-full bg-slate-200 transition-colors after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:border after:border-slate-300 after:bg-white after:transition-transform peer-checked:bg-brand-primary peer-checked:after:translate-x-5 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-slate-900"
        />
      </span>
    </label>
  );
}
function Choice({
  selected,
  title,
  detail,
  icon,
  onClick,
}: {
  selected: boolean;
  title: string;
  detail: string;
  icon: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`min-h-24 cursor-pointer rounded-2xl border p-3 text-left transition ${selected ? "border-slate-900 bg-lime-50 ring-2 ring-lime-300/60" : "border-slate-200 bg-slate-50 hover:border-slate-300"}`}
    >
      <span
        className={`mb-2 flex size-8 items-center justify-center rounded-xl ${selected ? "bg-lime-400 text-slate-900" : "bg-slate-200 text-slate-500"}`}
      >
        {icon}
      </span>
      <strong className="block text-xs text-slate-900">
        <LocalizedText value={title} />
      </strong>
      <span className="mt-0.5 block text-[10px] leading-snug text-slate-500">
        <LocalizedText value={detail} />
      </span>
    </button>
  );
}
function GiftTypeChoice({
  selected,
  title,
  detail,
  onClick,
}: {
  selected: boolean;
  title: string;
  detail: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`flex min-h-16 cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-left transition ${selected ? "border-slate-900 bg-white shadow-sm" : "border-slate-200 bg-slate-50/70 hover:border-slate-300"}`}
    >
      <span
        aria-hidden="true"
        className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border-2 ${selected ? "border-slate-900" : "border-slate-300"}`}
      >
        {selected && <span className="size-2 rounded-full bg-slate-900" />}
      </span>
      <span className="min-w-0">
        <strong className="block text-xs text-slate-900">
          <LocalizedText value={title} />
        </strong>
        <span className="mt-0.5 block text-[11px] font-normal leading-tight text-slate-500">
          <LocalizedText value={detail} />
        </span>
      </span>
    </button>
  );
}
function ColorChoices({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const translateUi = useCustomerText();
  return (
    <div>
      <span className={label}>
        <LocalizedText value={"ui.visualDesignOfTheCard"} />
      </span>
      <div className="mt-2 flex flex-wrap gap-2">
        {colors.map((c) => (
          <button
            key={c.id}
            type="button"
            title={translateUi(c.name)}
            aria-label={translateUi(c.name)}
            aria-pressed={value === c.id}
            onClick={() => onChange(c.id)}
            className={`size-7 cursor-pointer rounded-full bg-gradient-to-br ${c.cls} ${value === c.id ? "ring-2 ring-slate-900 ring-offset-2" : "hover:ring-2 hover:ring-slate-400"}`}
          />
        ))}
      </div>
    </div>
  );
}
export default function LoyaltyDialog({
  tab,
  entry,
  services,
  categories,
  onClose,
  onSave,
}: {
  tab: LoyaltyTab;
  entry: Entry | null;
  services: Service[];
  categories: ServiceCategory[];
  onClose: () => void;
  onSave: (entry: Entry) => Promise<boolean>;
}) {
  const translateUi = useCustomerText();
  const currencySign = useCurrencySymbol();
  const [draft, setDraft] = useState<Entry>(() => entry ?? initial(tab));
  const [error, setError] = useState("");
  const [picker, setPicker] = useState(false);
  const [serviceQuery, setServiceQuery] = useState("");
  const [pickerCategory, setPickerCategory] = useState("all");
  const [pendingServiceIds, setPendingServiceIds] = useState<string[]>([]);
  function change(patch: Record<string, unknown>) {
    setDraft((prev) => ({ ...prev, ...patch }) as Entry);
  }
  function openPicker() {
    setPendingServiceIds("serviceIds" in draft ? [...(draft.serviceIds ?? [])] : []);
    setServiceQuery("");
    setPickerCategory("all");
    setPicker(true);
  }
  function togglePendingService(id: string) {
    setPendingServiceIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }
  function applyPicker() {
    const names = services
      .filter((item) => pendingServiceIds.includes(item.id))
      .map((item) => item.name)
      .join(", ");
    change({
      serviceIds: pendingServiceIds,
      ...("nominal" in draft ? { serviceName: names } : { serviceNames: names }),
    });
    setPicker(false);
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (!draft.name.trim()) {
      setError("Ad daxil edin.");
      return;
    }
    if (
      "percent" in draft &&
      (!Number.isFinite(draft.percent) ||
        draft.percent < 1 ||
        draft.percent > 100 ||
        (draft.minAmount ?? 0) < 0 ||
        (draft.durationDays ?? 0) < 0)
    ) {
      setError("Faiz və məbləği yoxlayın.");
      return;
    }
    if (
      "nominal" in draft &&
      (!Number.isFinite(draft.nominal) ||
        draft.nominal < 1 ||
        !Number.isFinite(draft.salePrice) ||
        draft.salePrice < 0 ||
        (draft.durationDays ?? 0) < 0 ||
        (draft.type === "service" && !(draft.serviceIds?.length || draft.serviceName)))
    ) {
      setError("Nominalı və bağlı xidmətləri yoxlayın.");
      return;
    }
    if (
      "visitsCount" in draft &&
      (!Number.isInteger(draft.visitsCount) ||
        draft.visitsCount < 1 ||
        !Number.isFinite(draft.price) ||
        draft.price < 0 ||
        !Number.isInteger(draft.validityDays) ||
        draft.validityDays < 0)
    ) {
      setError("Ziyarət, qiymət və müddəti yoxlayın.");
      return;
    }
    let next: Entry = { ...draft, name: draft.name.trim() } as Entry;
    if ("nominal" in next && next.type === "general") next = { ...next, serviceIds: [], serviceName: "" };
    if ("visitsCount" in next) {
      const ids = next.serviceIds ?? [];
      next = {
        ...next,
        serviceNames:
          next.onlyAssignedServices === false
            ? "Bütün xidmətlər"
            : ids.length
              ? services
                  .filter((service) => ids.includes(service.id))
                  .map((service) => service.name)
                  .join(", ")
              : next.serviceNames || "Xidmət təyin edilməyib",
      };
    }
    if (await onSave(next)) onClose();
    else setError("Yadda saxlamaq mümkün olmadı.");
  }
  const title =
    tab === "cards_cashback"
      ? entry
        ? "Kartı / Qaydanı Redaktə Et"
        : "Yeni Kart / Qayda"
      : tab === "gift_cards"
        ? entry
          ? "Hədiyyə kartını redaktə et"
          : "Yeni hədiyyə kartı"
        : entry
          ? "Abunəliyi redaktə et"
          : "Yeni abunəlik";
  const description =
    tab === "cards_cashback"
      ? entry
        ? "Kartın parametrlərini və şərtlərini yeniləyin"
        : "Bu kart və ya qayda üçün ayrıca endirim və ya keşbek təyin edin"
      : tab === "gift_cards"
        ? "Hədiyyə kartının növü, nominalı, qiyməti və istifadə şərtləri"
        : entry
          ? "Mövcud abunəlik parametrlərini və xidmətlərini dəyişdirin"
          : "Müştərilər üçün abunəlik paketini tərtib edin";
  return (
    <BusinessEntryDialog
      title={translateUi(title)}
      description={translateUi(description)}
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="min-h-10 cursor-pointer rounded-xl bg-slate-100 px-4 text-xs font-bold text-slate-800"
          >
            <LocalizedText value={"ui.cancel"} />
          </button>
          <button
            type="submit"
            form="loyalty-entry-form"
            className="min-h-10 cursor-pointer rounded-xl bg-brand-primary px-4 text-xs font-bold text-slate-900"
          >
            <LocalizedText value={"ui.save"} />
          </button>
        </>
      }
      extra={
        picker && (
          <ServicePickerDialog
            description={
              "nominal" in draft
                ? translateUi("ui.mentionTheServicesForWhichTheGift")
                : translateUi("ui.specifyTheServicesForWhichTheSubscription")
            }
            services={services}
            categories={categories}
            query={serviceQuery}
            onQueryChange={setServiceQuery}
            category={pickerCategory}
            onCategoryChange={setPickerCategory}
            selected={pendingServiceIds}
            onToggle={togglePendingService}
            onApply={applyPicker}
            onClose={() => setPicker(false)}
          />
        )
      }
    >
      <form id="loyalty-entry-form" onSubmit={save} className="space-y-4 text-xs">
        <label className={label}>
          {tab === "cards_cashback"
            ? translateUi("ui.cardRuleName")
            : tab === "gift_cards"
              ? translateUi("ui.theNameOfTheGiftCard")
              : translateUi("ui.subscriptionName")}{" "}
          *
          <input
            className={field}
            value={draft.name}
            onChange={(e) => change({ name: e.target.value })}
            maxLength={100}
            required
            placeholder={
              tab === "cards_cashback"
                ? translateUi("ui.egNewCustomerWelcomeDiscount")
                : tab === "gift_cards"
                  ? `Məsələn: Standart Hədiyyə Kartı 50 ${currencySign}`
                  : translateUi("ui.forExampleMenSHairBeardPackage")
            }
          />
        </label>
        {"percent" in draft && (
          <>
            <div>
              <span className={label}>
                <LocalizedText value={"ui.cardRuleType"} />
              </span>
              <div className="mt-1.5 grid grid-cols-2 gap-2.5">
                <Choice
                  selected={draft.type === "discount"}
                  title="Endirim"
                  detail={translateUi("ui.interestIsDeductedDirectlyFromTheCheck")}
                  icon={<Percent size={17} />}
                  onClick={() => change({ type: "discount" })}
                />
                <Choice
                  selected={draft.type === "cashback"}
                  title={translateUi("ui.cashbackBonuses")}
                  detail={translateUi("ui.bonusesAreAccumulatedInTheCustomerS")}
                  icon={<CreditCard size={17} />}
                  onClick={() => change({ type: "cashback" })}
                />
              </div>
            </div>
            <label className={label}>
              {draft.type === "discount"
                ? translateUi("ui.discountPercentageOfThisRule")
                : translateUi("ui.thisRuleSCashbackPercentage")}{" "}
              *
              <input
                className={field}
                type="number"
                min="1"
                max="100"
                step="1"
                value={draft.percent}
                onChange={(e) => change({ percent: Number(e.target.value) })}
                required
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={label}>
                <LocalizedText value={"ui.minimumAmount"} />
                {currencySign})
                <input
                  className={field}
                  type="number"
                  min="0"
                  step="5"
                  value={draft.minAmount ?? 0}
                  onChange={(e) => change({ minAmount: Number(e.target.value) })}
                />
                <span className="mt-1 block text-[10px] font-normal text-slate-400">
                  <LocalizedText value={"ui.enter0ForNoLimit"} />
                </span>
              </label>
              <label className={label}>
                <LocalizedText value={"ui.durationDays"} />
                <input
                  className={field}
                  type="number"
                  min="0"
                  step="1"
                  value={draft.durationDays ?? 30}
                  onChange={(e) => change({ durationDays: Number(e.target.value) })}
                />
                <span className="mt-1 block text-[10px] font-normal text-slate-400">
                  <LocalizedText value={"ui.enter0ForNoExpiry"} />
                </span>
              </label>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={label}>
                <LocalizedText value={"ui.whoIsItApplicableTo"} />
                <select
                  className={field}
                  value={draft.target}
                  onChange={(e) => change({ target: e.target.value })}
                >
                  <option value="all">{translateUi("ui.allCustomers")}</option>
                  <option value="new">{translateUi("ui.newCustomersOnly")}</option>
                </select>
              </label>
              <label className={label}>
                <LocalizedText value={"ui.status3"} />
                <select
                  className={field}
                  value={draft.status}
                  onChange={(e) => change({ status: e.target.value })}
                >
                  <option value="active">{translateUi("ui.active2")}</option>
                  <option value="inactive">{translateUi("ui.inactive")}</option>
                </select>
              </label>
            </div>
            <label className={label}>
              <LocalizedText value={"ui.cardDesignColorStyle"} />
              <select
                className={field}
                value={draft.color ?? "slate"}
                onChange={(e) => change({ color: e.target.value })}
              >
                <option value="slate">{translateUi("ui.classicGraphite")}</option>
                <option value="silver">{translateUi("ui.silver")}</option>
                <option value="amber">{translateUi("ui.gold")}</option>
                <option value="purple">{translateUi("ui.purple")}</option>
                <option value="emerald">{translateUi("ui.emerald")}</option>
                <option value="rose">{translateUi("ui.ruby")}</option>
              </select>
            </label>
          </>
        )}
        {"nominal" in draft && (
          <>
            <div>
              <span className={label}>
                <LocalizedText value={"ui.giftCardType"} />
              </span>
              <div className="mt-1.5 grid gap-2.5 sm:grid-cols-2">
                <GiftTypeChoice
                  selected={draft.type === "general"}
                  title={translateUi("ui.generalCard")}
                  detail={translateUi("ui.itIsNotServiceSpecificAndApplies")}
                  onClick={() => change({ type: "general" })}
                />
                <GiftTypeChoice
                  selected={draft.type === "service"}
                  title={translateUi("ui.forASpecialService")}
                  detail={translateUi("ui.itIsSetOnlyForTheSelected")}
                  onClick={() => change({ type: "service" })}
                />
              </div>
            </div>
            {draft.type === "service" && (
              <ServiceSelector
                services={services}
                selected={draft.serviceIds ?? []}
                fallback={draft.serviceName}
                onOpen={openPicker}
              />
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <GiftNumberField
                id="gift-nominal"
                title={`Nominal (${currencySign}) *`}
                hint={translateUi("ui.balanceValue")}
                value={draft.nominal}
                onChange={(value) =>
                  change({
                    nominal: value,
                    salePrice: draft.salePrice === draft.nominal ? value : draft.salePrice,
                  })
                }
                suffix={`${currencySign}`}
                step="0.5"
                min={1}
                quick={[20, 50, 100, 200]}
              />
              <div>
                <GiftNumberField
                  id="gift-sale-price"
                  title={`${translateUi("ui.salePrice2")} (${currencySign}) *`}
                  hint={translateUi("ui.amountPaid")}
                  value={draft.salePrice}
                  onChange={(value) => change({ salePrice: value })}
                  suffix={`${currencySign}`}
                  step="0.5"
                  min={0}
                />
                <p className="mt-1 text-[11px] text-slate-400">
                  <LocalizedText value={"ui.theAmountToBePaidByThe"} />
                </p>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <GiftNumberField
                id="gift-duration"
                title={translateUi("ui.durationDays2")}
                hint={translateUi("ui.0Indefinite")}
                value={draft.durationDays ?? 90}
                onChange={(value) => change({ durationDays: value })}
                step="1"
                min={0}
                quick={[30, 60, 90, 0]}
                zeroLabel={translateUi("ui.indefinite")}
              />
              <div>
                <label htmlFor="gift-usage-limit" className={label}>
                  <LocalizedText value={"ui.usageLimit"} />
                </label>
                <select
                  id="gift-usage-limit"
                  className={field}
                  value={draft.usageLimit ?? 0}
                  onChange={(event) => change({ usageLimit: Number(event.target.value) })}
                >
                  {[0, 1, 2, 3, 5, 10].map((n) => (
                    <option key={n} value={n}>
                      {n === 0
                        ? translateUi("ui.unlimitedUse")
                        : n === 1
                          ? translateUi("ui.1TimeOneTime")
                          : `${n} ${translateUi("ui.times")}`}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-slate-400">
                  <LocalizedText value={"ui.howManyTimesCanTheCardBe"} />
                </p>
              </div>
            </div>
            <Toggle
              title={translateUi("ui.allowPartialUse")}
              description={translateUi("ui.afterAPartialPaymentTheRemainingBalance")}
              checked={draft.allowPartial ?? true}
              onChange={(v) => change({ allowPartial: v })}
            />
            <Toggle
              title={translateUi("ui.availableForSale")}
              description={translateUi("ui.enableThisSoThatAdministratorsCanSell")}
              checked={draft.availableForSale}
              onChange={(v) => change({ availableForSale: v })}
            />
            <Toggle
              title={translateUi("ui.cardStatusActive")}
              description={translateUi("ui.whenDeactivatedTheCardSAcceptanceAnd")}
              checked={draft.status === "active"}
              onChange={(v) => change({ status: v ? "active" : "inactive" })}
            />
            <ColorChoices value={draft.color ?? "amber"} onChange={(v) => change({ color: v })} />
          </>
        )}
        {"visitsCount" in draft && (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={label}>
                <LocalizedText value={"ui.numberOfVisits"} />
                <input
                  className={field}
                  type="number"
                  min="1"
                  max="1000"
                  step="1"
                  value={draft.visitsCount}
                  onChange={(e) => change({ visitsCount: Number(e.target.value) })}
                  required
                />
                <Quick values={[3, 5, 10, 20]} onPick={(n) => change({ visitsCount: n })} />
              </label>
              <label className={label}>
                <LocalizedText value={"ui.validityPeriodDays"} />
                <input
                  className={field}
                  type="number"
                  min="0"
                  max="3650"
                  step="1"
                  value={draft.validityDays}
                  onChange={(e) => change({ validityDays: Number(e.target.value) })}
                  required
                />
                <Quick
                  values={[30, 60, 90, 180]}
                  suffix={translateUi("ui.day")}
                  onPick={(n) => change({ validityDays: n })}
                />
              </label>
            </div>
            <label className={label}>
              <LocalizedText value={"ui.subscriptionPrice"} />
              {currencySign})
              <input
                className={field}
                type="number"
                min="0"
                max="50000"
                step="0.5"
                value={draft.price}
                onChange={(e) => change({ price: Number(e.target.value) })}
                required
              />
            </label>
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
              <Toggle
                title={translateUi("ui.designatedServicesOnly")}
                description={translateUi("ui.theSubscriptionCanOnlyBeUsedFor")}
                checked={draft.onlyAssignedServices ?? true}
                onChange={(v) => change({ onlyAssignedServices: v })}
              />
              {draft.onlyAssignedServices !== false && (
                <ServiceSelector
                  services={services}
                  selected={draft.serviceIds ?? []}
                  fallback={draft.serviceNames}
                  onOpen={openPicker}
                />
              )}
            </div>
            <Toggle
              title={translateUi("ui.availableOnline")}
              description={translateUi("ui.appointmentsCanBeBookedOnline")}
              checked={draft.availableOnline}
              onChange={(v) => change({ availableOnline: v })}
            />
            <Toggle
              title={translateUi("ui.skipUnusedVisits")}
              description={translateUi("ui.whenTheSubscriptionIsRenewedTheRemaining")}
              checked={draft.rollover ?? true}
              onChange={(v) => change({ rollover: v })}
            />
            <Toggle
              title={translateUi("ui.availableForSale")}
              description={translateUi("ui.enableThisOptionToAllowAdministratorsTo")}
              checked={draft.availableForSale}
              onChange={(v) => change({ availableForSale: v })}
            />
            <Toggle
              title={translateUi("ui.cardStatusActive")}
              description={translateUi("ui.whenDeactivatedTheSubscriptionIsKeptAs")}
              checked={draft.status === "active"}
              onChange={(v) => change({ status: v ? "active" : "inactive" })}
            />
            <ColorChoices value={draft.color ?? "purple"} onChange={(v) => change({ color: v })} />
          </>
        )}
        {error && (
          <p role="alert" className="rounded-lg bg-red-50 p-2 text-red-700">
            <LocalizedText value={error} />
          </p>
        )}
      </form>
    </BusinessEntryDialog>
  );
}
function ServiceSelector({
  services,
  selected,
  fallback,
  onOpen,
}: {
  services: Service[];
  selected: string[];
  fallback?: string;
  onOpen: () => void;
}) {
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-3.5">
      <div className="mb-2 flex items-center justify-between">
        <strong className="text-xs">
          <LocalizedText value={"ui.linkedServices"} />
        </strong>
        <span className="text-[10px] text-slate-400">
          {selected.length || (fallback ? fallback.split(",").length : 0)}{" "}
          <LocalizedText value={"ui.hasBeenSelected"} />
        </span>
      </div>
      <button
        type="button"
        onClick={onOpen}
        className="flex min-h-12 w-full cursor-pointer items-center justify-between rounded-xl border border-dashed border-amber-300 bg-white p-3 text-left text-xs font-bold"
      >
        <span>
          {selected.length
            ? services
                .filter((x) => selected.includes(x.id))
                .map((x) => x.name)
                .join(", ")
            : fallback || <LocalizedText value={"ui.selectAService2"} />}
        </span>
        <span className="shrink-0 rounded-lg bg-brand-primary px-2 py-1">
          <LocalizedText value={"ui.openTheList"} />
        </span>
      </button>
    </div>
  );
}

function ServicePickerDialog({
  description,
  services,
  categories,
  query,
  onQueryChange,
  category,
  onCategoryChange,
  selected,
  onToggle,
  onApply,
  onClose,
}: {
  description: string;
  services: Service[];
  categories: ServiceCategory[];
  query: string;
  onQueryChange: (value: string) => void;
  category: string;
  onCategoryChange: (value: string) => void;
  selected: string[];
  onToggle: (id: string) => void;
  onApply: () => void;
  onClose: () => void;
}) {
  const translateUi = useCustomerText();
  const filtered = services.filter(
    (item) =>
      (category === "all" || item.categoryId === category) &&
      item.name.toLocaleLowerCase("az-AZ").includes(query.toLocaleLowerCase("az-AZ")),
  );
  return (
    <BusinessEntryDialog
      title={translateUi("ui.serviceSelection")}
      description={description}
      onClose={onClose}
      scrollContent
      footer={
        <>
          <span className="mr-auto self-center text-xs font-medium text-slate-500">
            {selected.length} <LocalizedText value={"ui.serviceSelected"} />
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-10 cursor-pointer rounded-xl bg-slate-100 px-4 text-xs font-bold"
          >
            <LocalizedText value={"ui.cancel"} />
          </button>
          <button
            type="button"
            onClick={onApply}
            className="min-h-10 cursor-pointer rounded-xl bg-brand-primary px-4 text-xs font-bold"
          >
            <LocalizedText value={"ui.confirm2"} />
          </button>
        </>
      }
    >
      <div className="flex min-h-0 flex-1 flex-col gap-3">
        <div className="shrink-0 space-y-2.5">
          <div className="relative">
            <Search
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              autoFocus
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              aria-label={translateUi("ui.searchForAService")}
              placeholder={translateUi("ui.searchByServiceName2")}
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs font-medium outline-none placeholder:text-slate-400 focus:border-slate-900 focus:bg-white"
            />
          </div>
          <div className="no-scrollbar flex w-full min-w-0 items-center gap-1.5 overflow-x-auto pb-1">
            {[{ id: "all", name: "Hamısı" }, ...categories].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onCategoryChange(item.id)}
                aria-pressed={category === item.id}
                className={`min-h-8 shrink-0 cursor-pointer whitespace-nowrap rounded-lg px-3 text-[11px] font-semibold ${category === item.id ? "bg-brand-primary text-slate-900" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
              >
                {item.id === "all" ? translateUi(item.name) : item.name}
              </button>
            ))}
          </div>
        </div>
        <div className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/50">
          {filtered.map((service) => (
            <label
              key={service.id}
              className="flex min-h-11 cursor-pointer items-center gap-2.5 px-3 py-2 hover:bg-white"
            >
              <input
                type="checkbox"
                checked={selected.includes(service.id)}
                onChange={() => onToggle(service.id)}
                className="size-4 shrink-0 accent-lime-400"
              />
              <span className="text-xs font-medium text-slate-800">{service.name}</span>
            </label>
          ))}
          {filtered.length === 0 && (
            <p className="p-5 text-center text-xs text-slate-500">
              <LocalizedText value={"ui.noServicesFound2"} />
            </p>
          )}
        </div>
      </div>
    </BusinessEntryDialog>
  );
}
