import { useWaText } from "../automationText";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import BusinessEntryDialog from "../components/BusinessEntryDialog";
import BusinessDatePicker from "@/features/business/components/BusinessDatePicker";
import type { Campaign, Promo } from "./marketing";
import LocalizedText from "@/features/locale/LocalizedText";
import { useCustomerText } from "@/features/locale/customerText";

const control =
  "mt-1.5 h-10 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-900 outline-none transition focus:border-slate-900 focus:bg-white";
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block min-w-0 text-xs font-bold text-slate-700">
      <LocalizedText value={label} />
      {children}
    </label>
  );
}
function newCampaign(target: Campaign["target"] = "all"): Campaign {
  return {
    id: crypto.randomUUID(),
    name: "",
    channel: "whatsapp",
    type: "broadcast",
    target,
    message: "",
    schedule: "immediate",
    status: "active",
    sentCount: 0,
    deliveredCount: 0,
    convertedCount: 0,
  };
}
function newPromo(): Promo {
  return {
    id: crypto.randomUUID(),
    name: "",
    code: "",
    discountType: "percent",
    discountValue: 15,
    minOrder: 30,
    usageLimit: 100,
    usedCount: 0,
    startDate: "",
    endDate: "",
    status: "active",
    serviceScope: "all",
  };
}

export default function MarketingDialog({
  kind,
  item,
  initialTarget,
  usedCodes,
  serverMode,
  onClose,
  onSave,
}: {
  kind: "campaign" | "promo";
  item: Campaign | Promo | null;
  initialTarget?: Campaign["target"];
  usedCodes: string[];
  serverMode: boolean;
  onClose: () => void;
  onSave: (item: Campaign | Promo) => Promise<boolean>;
}) {
  const wa = useWaText();
  const translateUi = useCustomerText();
  const [draft, setDraft] = useState<Campaign | Promo>(
    () => item ?? (kind === "campaign" ? newCampaign(initialTarget) : newPromo()),
  );
  const [error, setError] = useState("");
  const messageRef = useRef<HTMLTextAreaElement>(null);
  function change(patch: Partial<Campaign & Promo>) {
    setDraft((current) => ({ ...current, ...patch }) as Campaign | Promo);
  }
  function insertVariable(token: string) {
    if (!("message" in draft)) return;
    const field = messageRef.current;
    const start = field?.selectionStart ?? draft.message.length;
    const end = field?.selectionEnd ?? start;
    change({ message: draft.message.slice(0, start) + token + draft.message.slice(end) });
    requestAnimationFrame(() => {
      field?.focus();
      field?.setSelectionRange(start + token.length, start + token.length);
    });
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (kind === "campaign" && "message" in draft) {
      if (draft.schedule === "auto" && (!draft.runAt || Date.parse(draft.runAt) <= Date.now()))
        return setError(wa("future"));
      if (!draft.name.trim() || !draft.message.trim())
        return setError("Kampaniyanın adı və mesaj mətni tələb olunur.");
      if (
        await onSave({
          ...draft,
          runAt: draft.schedule === "auto" ? draft.runAt : null,
          name: draft.name.trim(),
          message: draft.message.trim(),
        })
      )
        onClose();
      else setError("Yadda saxlamaq mümkün olmadı.");
      return;
    }
    if (!("code" in draft)) return;
    const code = draft.code.trim().toLocaleUpperCase("az-AZ");
    if (!/^[A-Z0-9_-]{3,30}$/.test(code))
      return setError("Promokod 3–30 latın hərfi, rəqəm, _ və ya - ola bilər.");
    if (usedCodes.some((value) => value === code && value !== (item && "code" in item ? item.code : "")))
      return setError("Bu promokod artıq mövcuddur.");
    if (
      !draft.name.trim() ||
      draft.discountValue <= 0 ||
      (draft.discountType === "percent" && draft.discountValue > 100) ||
      draft.minOrder < 0 ||
      draft.usageLimit < 0
    )
      return setError("Promokod şərtlərini düzgün daxil edin.");
    if (draft.startDate && draft.endDate && draft.endDate < draft.startDate)
      return setError("Bitmə tarixi başlanğıcdan əvvəl ola bilməz.");
    if (await onSave({ ...draft, name: draft.name.trim(), code })) onClose();
    else setError("Yadda saxlamaq mümkün olmadı.");
  }
  return (
    <BusinessEntryDialog
      title={
        item
          ? kind === "campaign"
            ? translateUi("ui.editCampaign")
            : translateUi("ui.editPromoCode")
          : kind === "campaign"
            ? translateUi("ui.newCampaign")
            : translateUi("ui.newPromoCode")
      }
      description={
        kind === "campaign"
          ? translateUi("ui.smsAndWhatsappNotificationCampaignSettings")
          : translateUi("ui.discountPromoCodeTermsAndUsageLimit")
      }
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
            form="marketing-entry-form"
            className="min-h-10 cursor-pointer rounded-xl bg-brand-primary px-4 text-xs font-bold text-slate-900"
          >
            <LocalizedText value={"ui.save"} />
          </button>
        </>
      }
    >
      <form id="marketing-entry-form" onSubmit={save} className="space-y-4 text-xs">
        {kind === "campaign" && "message" in draft && (
          <>
            {!item && (
              <Field label={translateUi("ops.template")}>
                <select
                  className={control}
                  value=""
                  disabled={!!draft.message.trim() || !!draft.name.trim()}
                  onChange={(e) => {
                    const target = e.target.value as Campaign["target"];
                    if (!target) return;
                    change({
                      target,
                      name: translateUi("ops." + target),
                      message: translateUi("ops." + target + "Text"),
                      status: "draft",
                      schedule: "draft",
                      type: "broadcast",
                    });
                  }}
                >
                  <option value="">{translateUi("ops.choose")}</option>
                  {(["risk", "birthdays", "new", "vip", "all"] as const).map((k) => (
                    <option value={k} key={k}>
                      {translateUi("ops." + k)}
                    </option>
                  ))}
                </select>
              </Field>
            )}
            <Field label={translateUi("ui.campaignName")}>
              <input
                className={control}
                value={draft.name}
                onChange={(e) => change({ name: e.target.value })}
                placeholder={translateUi("ui.eGBirthdayWishesAndA15")}
                maxLength={100}
                required
              />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={translateUi("ui.channel")}>
                <select
                  className={control}
                  value={draft.channel}
                  onChange={(e) =>
                    change({
                      channel: e.target.value as Campaign["channel"],
                      schedule: e.target.value === "sms" ? "draft" : draft.schedule,
                    })
                  }
                >
                  <option value="whatsapp">{translateUi("ui.whatsappNotification")}</option>
                  <option value="sms">{translateUi("ui.smsMessage")}</option>
                </select>
              </Field>
              <Field label={translateUi("ui.campaignType")}>
                <select
                  className={control}
                  value={draft.type}
                  onChange={(e) => change({ type: e.target.value as Campaign["type"] })}
                >
                  <option value="automated">{translateUi("ui.automatedSequenceTrigger")}</option>
                  <option value="broadcast">{translateUi("ui.oneTimeBulkSend")}</option>
                </select>
              </Field>
            </div>
            <Field label={translateUi("ui.targetAudienceSegment")}>
              <select
                className={control}
                value={draft.target}
                onChange={(e) => change({ target: e.target.value as Campaign["target"] })}
              >
                <option value="all">{translateUi("ui.allCustomers")}</option>
                <option value="birthdays">{translateUi("ui.upcomingBirthdays3DaysBefore")}</option>
                <option value="risk">{translateUi("ui.passiveCustomersThoseWhoHaveNotVisited")}</option>
                <option value="vip">{translateUi("ui.vipRegularCustomers")}</option>
                <option value="new">{translateUi("ui.newRegistrants")}</option>
              </select>
            </Field>
            <Field label={translateUi("ui.messageText2")}>
              <textarea
                ref={messageRef}
                className={`${control} min-h-28 resize-y py-3`}
                value={draft.message}
                onChange={(e) => change({ message: e.target.value })}
                placeholder={translateUi("ui.helloNameWeHaveASpecialGift")}
                maxLength={1000}
                required
              />
            </Field>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] text-slate-500">
                <LocalizedText value={"ui.variables"} />
              </span>
              {["{ad}", "{salon}", "{promokod}", "{vaxt}"].map((token) => (
                <button
                  key={token}
                  type="button"
                  onClick={() => insertVariable(token)}
                  className="cursor-pointer rounded-md bg-slate-100 px-2 py-1 font-mono text-[11px] text-slate-700 hover:bg-slate-200"
                >
                  {token}
                </button>
              ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <p className="col-span-full text-xs text-slate-500">{wa("audience")}</p>
              {draft.schedule === "auto" && (
                <label className="col-span-full min-w-0">
                  {wa("when")}
                  <input
                    className={control + " w-full min-w-0"}
                    type="datetime-local"
                    required
                    value={
                      draft.runAt
                        ? new Date(
                            Date.parse(draft.runAt) - new Date(draft.runAt).getTimezoneOffset() * 60000,
                          )
                            .toISOString()
                            .slice(0, 16)
                        : ""
                    }
                    onChange={(e) =>
                      change({ runAt: e.target.value ? new Date(e.target.value).toISOString() : null })
                    }
                  />
                </label>
              )}
              <Field label={translateUi("ui.sendingMode")}>
                <select
                  className={control}
                  value={draft.schedule ?? "auto"}
                  onChange={(e) => change({ schedule: e.target.value as Campaign["schedule"] })}
                >
                  <option disabled={draft.channel !== "whatsapp"} value="auto">
                    {translateUi("ui.onAnAutomaticSchedule")}
                  </option>
                  <option value="immediate">{wa("manual")}</option>
                  <option value="draft">{translateUi("ui.saveAsADraftOnly")}</option>
                </select>
              </Field>
              <Field label={translateUi("ui.status3")}>
                <select
                  className={control}
                  value={draft.status}
                  onChange={(e) => change({ status: e.target.value as Campaign["status"] })}
                >
                  <option value="active">{translateUi("ui.active2")}</option>
                  <option value="inactive">{translateUi("ui.inactive")}</option>
                  <option value="draft">{translateUi("ui.draft")}</option>
                </select>
              </Field>
            </div>
          </>
        )}
        {kind === "promo" && "code" in draft && (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={translateUi("ui.promoCode")}>
                <input
                  className={`${control} font-mono font-bold`}
                  value={draft.code}
                  onChange={(e) => change({ code: e.target.value.toUpperCase() })}
                  placeholder={translateUi("ui.eGSummer2026")}
                  maxLength={30}
                  required
                />
              </Field>
              <Field label={translateUi("ui.campaignDescription")}>
                <input
                  className={control}
                  value={draft.name}
                  onChange={(e) => change({ name: e.target.value })}
                  placeholder={translateUi("ui.eGSummerDiscountCampaign")}
                  maxLength={100}
                  required
                />
              </Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={translateUi("ui.discountType")}>
                <select
                  className={control}
                  value={draft.discountType}
                  onChange={(e) => change({ discountType: e.target.value as Promo["discountType"] })}
                >
                  <option value="percent">{translateUi("ui.discountInPercentage")}</option>
                  <option value="fixed">{translateUi("ui.fixedAmount")}</option>
                </select>
              </Field>
              <Field
                label={
                  draft.discountType === "percent"
                    ? translateUi("ui.amountOfDiscount")
                    : translateUi("ui.amountOfDiscount2")
                }
              >
                <input
                  className={control}
                  type="number"
                  min="1"
                  max={draft.discountType === "percent" ? 100 : undefined}
                  step={draft.discountType === "percent" ? "1" : "0.01"}
                  value={draft.discountValue}
                  onChange={(e) => change({ discountValue: Number(e.target.value) })}
                  required
                />
              </Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={translateUi("ui.minOrderAmount")}>
                <input
                  className={control}
                  type="number"
                  min="0"
                  step="1"
                  value={draft.minOrder}
                  onChange={(e) => change({ minOrder: Number(e.target.value) })}
                />
              </Field>
              <Field label={translateUi("ui.usageLimit0Unlimited")}>
                <input
                  className={control}
                  type="number"
                  min="0"
                  step="1"
                  value={draft.usageLimit}
                  onChange={(e) => change({ usageLimit: Number(e.target.value) })}
                />
              </Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="min-w-0 text-xs font-bold text-slate-700">
                <div className="mb-1.5">
                  <LocalizedText value={"ui.startDate4"} />
                </div>
                <BusinessDatePicker
                  value={draft.startDate}
                  onChange={(value) => change({ startDate: value })}
                  label={translateUi("ui.startDate4")}
                />
              </div>
              <div className="min-w-0 text-xs font-bold text-slate-700">
                <div className="mb-1.5">
                  <LocalizedText value={"ui.endDate"} />
                </div>
                <BusinessDatePicker
                  value={draft.endDate}
                  onChange={(value) => change({ endDate: value })}
                  label={translateUi("ui.endDate")}
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={translateUi("ui.serviceAssignment")}>
                <select
                  className={control}
                  value={draft.serviceScope ?? "all"}
                  onChange={(e) => change({ serviceScope: e.target.value as Promo["serviceScope"] })}
                >
                  <option value="all">{translateUi("ui.allSales")}</option>
                  {!serverMode && <option value="specific">{translateUi("ui.specialServicesOnly")}</option>}
                </select>
              </Field>
              <Field label={translateUi("ui.status3")}>
                <select
                  className={control}
                  value={draft.status}
                  onChange={(e) => change({ status: e.target.value as Promo["status"] })}
                >
                  <option value="active">{translateUi("ui.active2")}</option>
                  <option value="inactive">{translateUi("ui.inactive")}</option>
                </select>
              </Field>
            </div>
          </>
        )}
        {error && (
          <p role="alert" className="text-xs font-semibold text-rose-700">
            <LocalizedText value={error} />
          </p>
        )}
      </form>
    </BusinessEntryDialog>
  );
}
