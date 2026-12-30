import CorrectionSettings from "./CorrectionSettings";
import { businessControlClass, businessLabelClass } from "../components/BusinessField";
import { useState, type FormEvent } from "react";
import BusinessFormDialog from "../components/BusinessFormDialog";
const field = businessControlClass;
import CategoryIconPicker, { type CategoryIcon } from "../components/CategoryIconPicker";
import { FormSections } from "../components/BusinessTabs";
import type { Resource, ResourceCategory } from "../resources/resources";
import type { Product, TechCard } from "../products/products";
import type { StaffMember } from "../staff/staff";
import {
  type Service,
  type ServiceCategory,
  type ServiceData,
  type ServiceGender,
  type PriceType,
} from "./services";
import { ServiceComboEditor, ServiceOnlineEditor, ServiceNotifications } from "./ServiceAdvancedSections";
import ServiceResourceEditor from "./ServiceResourceEditor";
import ServiceMaterialsEditor from "./ServiceMaterialsEditor";
import { cardItems } from "./serviceMaterialItems";
import ServiceGeneralFields from "./ServiceGeneralFields";
import ServiceStaffEditor from "./ServiceStaffEditor";
import StaffMaterialsDialog from "./StaffMaterialsDialog";
import ServiceTranslations from "./ServiceTranslations";
import LocalizedText from "@/features/locale/LocalizedText";
import { useCustomerText } from "@/features/locale/customerText";
function Actions({ onClose }: { onClose: () => void }) {
  return (
    <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
      <button
        type="button"
        onClick={onClose}
        className="min-h-11 cursor-pointer rounded-xl bg-slate-100 px-5 font-semibold"
      >
        <LocalizedText value={"ui.cancel2"} />
      </button>
      <button
        data-guide="services.save"
        type="submit"
        className="min-h-11 cursor-pointer rounded-xl bg-brand-primary px-5 font-bold"
      >
        <LocalizedText value={"ui.save"} />
      </button>
    </div>
  );
}
export function ServiceCategoryDialog({
  initial,
  error,
  onClose,
  onSave,
}: {
  initial?: ServiceCategory;
  error?: string;
  onClose: () => void;
  onSave: (item: ServiceCategory) => Promise<void> | void;
}) {
  const translateUi = useCustomerText();
  const [icon, setIcon] = useState<CategoryIcon>((initial?.icon as CategoryIcon) ?? "scissors");
  const [saving, setSaving] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name")).trim();
    if (!name) return;
    setSaving(true);
    try {
      await onSave({
        id: initial?.id ?? crypto.randomUUID(),
        name,
        icon,
        description: String(form.get("description")).trim(),
      });
    } finally {
      setSaving(false);
    }
  }
  return (
    <BusinessFormDialog
      title={initial ? translateUi("ui.editCategory") : translateUi("ui.newCategory")}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-4">
        <label className={businessLabelClass}>
          <LocalizedText value={"ui.name"} />
          <input
            name="name"
            required
            maxLength={100}
            autoFocus
            defaultValue={initial?.name}
            className={field}
          />
        </label>
        <CategoryIconPicker
          value={icon}
          onChange={setIcon}
          options={[
            "scissors",
            "spa",
            "nail",
            "laser",
            "medical",
            "dental",
            "heart",
            "chair",
            "room",
            "bed",
            "car",
            "dumbbell",
            "paw",
            "sparkles",
            "folder",
          ]}
        />
        <label className={businessLabelClass}>
          <LocalizedText value={"ui.description2"} />
          <textarea
            name="description"
            maxLength={300}
            rows={3}
            defaultValue={initial?.description}
            className={`${field} py-3`}
          />
        </label>
        {error && (
          <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
            <LocalizedText value={error} />
          </p>
        )}
        {saving && (
          <p className="text-xs text-slate-500">
            <LocalizedText value={"ui.saving"} />
          </p>
        )}
        <Actions onClose={onClose} />
      </form>
    </BusinessFormDialog>
  );
}
export function ServiceDialog({
  initial,
  initialTab = "general",
  businessId,
  defaultCategoryId = "",
  data,
  staff,
  staffAvailable = true,
  resources,
  resourceCategories,
  products,
  techCards,
  onClose,
  onSave,
}: {
  initial?: Service;
  initialTab?: "general" | "team" | "notifications";
  businessId: string;
  defaultCategoryId?: string;
  data: ServiceData;
  staff: StaffMember[];
  staffAvailable?: boolean;
  resources: Resource[];
  resourceCategories: ResourceCategory[];
  products: Product[];
  techCards: TechCard[];
  onClose: () => void;
  onSave: (item: Service) => Promise<boolean | string> | boolean | string;
}) {
  const translateUi = useCustomerText();
  const [tab, setTab] = useState<
    "general" | "team" | "resources" | "materials" | "online" | "translations" | "notifications"
  >(staffAvailable ? initialTab : "general");
  const [saving, setSaving] = useState(false);
  const [format, setFormat] = useState<"individual" | "group">(
    initial?.format === "group" ? "group" : "individual",
  );
  const [isCombo, setIsCombo] = useState(initial?.isCombo ?? initial?.format === "combo");
  const linkedCard =
    techCards.find((card) => card.id === initial?.techCardId) ??
    techCards.find((card) => card.serviceId === initial?.id);
  const [techCardId, setTechCardId] = useState(initial?.techCardId || linkedCard?.id || "");
  const [materialItems, setMaterialItems] = useState(
    initial?.materialItems?.length ? initial.materialItems : cardItems(linkedCard),
  );
  const [gender, setGender] = useState<ServiceGender>(initial?.gender ?? "all");
  const [priceType, setPriceType] = useState<PriceType>(initial?.priceType ?? "fixed");
  const [staffIds, setStaffIds] = useState(initial?.staffIds ?? []);
  const [resourceIds, setResourceIds] = useState(initial?.resourceIds ?? []);
  const [productIds, setProductIds] = useState(initial?.productIds ?? []);
  const [comboIds, setComboIds] = useState(initial?.comboIds ?? []);
  const [comboItems, setComboItems] = useState(initial?.comboItems ?? []);
  const [staffProductIds] = useState(initial?.staffProductIds ?? {});
  const [staffOverrides, setStaffOverrides] = useState(initial?.staffOverrides ?? {});
  const [materialsStaffId, setMaterialsStaffId] = useState<string | null>(null);
  const [onlineSettings, setOnlineSettings] = useState(
    initial?.onlineSettings ?? {
      minAdvanceHours: 1,
      maxAdvanceDays: 30,
      reminderEnabled: true,
      reminderHours: 24,
      reminderText: "",
      reviewRequestEnabled: true,
    },
  );
  const [translations, setTranslations] = useState(initial?.translations ?? {});
  const [error, setError] = useState("");
  const [onlineBooking, setOnlineBooking] = useState(initial?.onlineBooking ?? true);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setError("");
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const priceText = String(form.get("price") ?? "");
    const price = priceText.trim() === "" ? NaN : Number(priceText);
    const priceMaxText = String(form.get("priceMax") ?? "");
    const priceMax = priceMaxText.trim() === "" ? NaN : Number(priceMaxText);
    const durationText = String(form.get("duration") ?? "");
    const duration = durationText.trim() === "" ? NaN : Number(durationText);
    const breakTime = Number(form.get("breakTime"));
    const bufferTime = Number(form.get("bufferTime"));
    const capacity = Number(form.get("capacity"));
    if (
      !name ||
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isInteger(duration) ||
      duration < 5 ||
      duration > 720
    ) {
      setTab("general");
      setError("Ad, qiymət və müddəti düzgün doldurun.");
      return;
    }
    if (priceType === "range" && (priceMax < price || !Number.isFinite(priceMax))) {
      setTab("general");
      setError("Maksimum qiymət minimum qiymətdən az ola bilməz.");
      return;
    }
    if (isCombo && comboIds.length < 2) {
      setTab("general");
      setError("Kompleks üçün ən azı iki xidmət seçin.");
      return;
    }
    if (format === "group" && (!Number.isInteger(capacity) || capacity < 2 || capacity > 100)) {
      setTab("general");
      setError("Qrup tutumu ən azı 2 olmalıdır.");
      return;
    }
    if (isCombo && comboItems.some((item) => item.price < 0 || item.duration < 5)) {
      setTab("general");
      setError("Kompleks xidmətlərinin qiymətini və müddətini yoxlayın.");
      return;
    }
    if (
      Object.entries(staffOverrides).some(
        ([id, item]) =>
          staffIds.includes(id) &&
          ((item.price !== undefined && (!Number.isFinite(item.price) || item.price < 0)) ||
            (item.duration !== undefined &&
              (!Number.isInteger(item.duration) || item.duration < 5 || item.duration > 720)) ||
            (item.useCustomMaterials &&
              item.materials?.some(
                (material) => !Number.isFinite(material.quantity) || material.quantity <= 0,
              ))),
      )
    ) {
      setTab("team");
      setError("Ustaların fərdi qiymət, müddət və materiallarını yoxlayın.");
      return;
    }
    if (materialItems.some((item) => !Number.isFinite(item.quantity) || item.quantity <= 0)) {
      setTab("materials");
      setError("Material miqdarlarını yoxlayın.");
      return;
    }
    if (
      onlineSettings.depositType === "percent" &&
      ((onlineSettings.depositValue ?? 0) < 0 || (onlineSettings.depositValue ?? 0) > 100)
    ) {
      setTab("online");
      setError("Depozit faizi 0–100 arasında olmalıdır.");
      return;
    }
    if (onlineSettings.minAdvanceHours < 0 || onlineSettings.maxAdvanceDays < 1) {
      setTab("online");
      setError("Onlayn qəbul vaxtlarını yoxlayın.");
      return;
    }
    if (
      (onlineSettings.reminderEnabled && onlineSettings.reminderHours < 1) ||
      onlineSettings.corrections?.some(
        (r) =>
          r.enabled &&
          (![r.start, r.end, r.duration, r.limit, r.price].every(Number.isFinite) ||
            r.start < 1 ||
            r.end < r.start ||
            r.end > 365 ||
            r.price < 0 ||
            r.duration < 5 ||
            r.duration > 600 ||
            r.limit < 1 ||
            r.limit > 10),
      ) ||
      (onlineSettings.repeatReminderEnabled && (onlineSettings.repeatReminderDays ?? 0) < 1)
    ) {
      setTab("notifications");
      setError("Bildiriş vaxtlarını yoxlayın.");
      return;
    }
    setSaving(true);
    try {
      const saved = await onSave({
        id: initial?.id ?? crypto.randomUUID(),
        businessId: initial?.businessId ?? businessId,
        name,
        categoryId: String(form.get("categoryId") ?? ""),
        description: String(form.get("description") ?? "").trim(),
        price,
        priceMax: priceType === "range" ? priceMax : price,
        priceType,
        duration,
        breakTime,
        bufferTime,
        gender,
        format,
        capacity: format === "group" ? capacity : 1,
        staffIds: staffAvailable ? staffIds : [],
        resourceIds,
        productIds,
        isCombo,
        techCardId: techCardId || undefined,
        materialItems,
        comboIds: isCombo ? comboIds : [],
        comboItems: isCombo ? comboItems.filter((item) => comboIds.includes(item.serviceId)) : [],
        staffProductIds: staffAvailable ? staffProductIds : {},
        staffOverrides: staffAvailable ? staffOverrides : {},
        onlineSettings: {
          ...onlineSettings,
          corrections: onlineSettings.corrections
            ?.filter((r) => r.staffId === "all" || staff.some((s) => s.id === r.staffId))
            .map((r) =>
              r.enabled
                ? {
                    ...r,
                    notifyDay:
                      r.notifyDay && r.notifyDay >= r.start && r.notifyDay <= r.end ? r.notifyDay : null,
                  }
                : {
                    staffId: r.staffId,
                    enabled: false,
                    price: 0,
                    duration: 30,
                    start: 7,
                    end: 14,
                    limit: 1,
                    online: true,
                    notify: false,
                    restore: true,
                    commission: true,
                  },
            ),
          workPhotos: (onlineSettings.workPhotos ?? []).filter((photo) => staffIds.includes(photo.staffId)),
        },
        translations,
        onlineBooking,
      });
      if (saved !== true)
        setError(
          typeof saved === "string" ? saved : "Məlumatları saxlamaq mümkün olmadı. Sahələri yoxlayın.",
        );
    } finally {
      setSaving(false);
    }
  }
  const selectableServices = data.services.filter(
    (service) => service.id !== initial?.id && service.format !== "combo" && !service.isCombo,
  );
  return (
    <BusinessFormDialog
      title={initial ? translateUi("ui.editService") : translateUi("ui.addANewService")}
      description={translateUi("ui.namePriceAndTurnaroundTimeOfThe")}
      onClose={onClose}
      scrollContent
    >
      <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <FormSections
          label="ui.serviceForm"
          value={tab}
          items={
            [
              { id: "general", label: "Əsas məlumat" },
              { id: "online", label: "Onlayn qəbul" },
              ...(staffAvailable ? [{ id: "team", label: "Ustalar" } as const] : []),
              { id: "resources", label: "Resurslar" },
              { id: "materials", label: "Materiallar" },
              { id: "translations", label: "Dillər" },
              { id: "notifications", label: "Bildirişlər" },
            ] as const
          }
          centered
          onChange={(id) => setTab(id)}
        />
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1 pt-3">
          <div className={tab === "general" ? "" : "hidden"}>
            <ServiceGeneralFields
              initial={initial}
              categories={data.categories}
              defaultCategoryId={defaultCategoryId}
              format={format}
              onFormatChange={setFormat}
              gender={gender}
              onGenderChange={setGender}
              priceType={priceType}
              onPriceTypeChange={setPriceType}
              isCombo={isCombo}
              onComboChange={setIsCombo}
              comboContent={
                <ServiceComboEditor
                  selectedIds={comboIds}
                  services={selectableServices}
                  items={comboItems}
                  onChange={setComboItems}
                  onSelectedChange={setComboIds}
                />
              }
            />
          </div>
          <div className={tab === "online" ? "space-y-4" : "hidden"}>
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/80 p-3.5">
              <span className="min-w-0">
                <strong className="block text-xs text-slate-900">
                  <LocalizedText value={"ui.enabledForOnlineAppointments"} />
                </strong>
                <span className="text-[11px] text-slate-500">
                  <LocalizedText value={"ui.customersShouldBeAbleToOrderThis"} />
                </span>
              </span>
              <span className="relative inline-flex shrink-0 items-center">
                <input
                  name="onlineBooking"
                  type="checkbox"
                  checked={onlineBooking}
                  onChange={(event) => setOnlineBooking(event.target.checked)}
                  className="peer sr-only"
                />
                <span
                  aria-hidden="true"
                  className="h-6 w-11 rounded-full bg-slate-200 transition-colors peer-checked:bg-brand-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-slate-900 after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow-sm after:transition-transform peer-checked:after:translate-x-5"
                />
              </span>
            </label>
            {!onlineBooking && (
              <div className="rounded-2xl border border-slate-200 bg-slate-100/90 p-3.5 text-[11px] leading-relaxed text-slate-600">
                <strong>
                  <LocalizedText value={"ui.onlineAppointmentsAreDisabled"} />
                </strong>{" "}
                <LocalizedText value={"ui.thisServiceWillNotBeDisplayedTo"} />
              </div>
            )}
            <fieldset disabled={!onlineBooking} className={`min-w-0 ${onlineBooking ? "" : "opacity-50"}`}>
              <ServiceOnlineEditor value={onlineSettings} onChange={setOnlineSettings} />
            </fieldset>
          </div>
          <div className={tab === "team" ? "space-y-3" : "hidden"}>
            <ServiceStaffEditor
              staff={staff}
              selectedIds={staffIds}
              onChange={setStaffIds}
              overrides={staffOverrides}
              onOverridesChange={setStaffOverrides}
              onMaterials={setMaterialsStaffId}
              workPhotos={onlineSettings.workPhotos ?? []}
              onWorkPhotosChange={(workPhotos) =>
                setOnlineSettings((current) => ({ ...current, workPhotos }))
              }
            />
          </div>
          <div className={tab === "resources" ? "space-y-3" : "hidden"}>
            <ServiceResourceEditor
              resources={resources}
              categories={resourceCategories}
              selectedIds={resourceIds}
              onChange={setResourceIds}
            />
          </div>
          <div className={tab === "materials" ? "space-y-4" : "hidden"}>
            <ServiceMaterialsEditor
              cards={techCards}
              products={products}
              cardId={techCardId}
              onCardChange={setTechCardId}
              items={materialItems}
              onItemsChange={(items) => {
                setMaterialItems(items);
                setProductIds(items.map((item) => item.productId));
              }}
            />
          </div>
          <div className={tab === "translations" ? "space-y-3" : "hidden"}>
            <ServiceTranslations value={translations} onChange={setTranslations} />
          </div>
          <div className={tab === "notifications" ? "space-y-3" : "hidden"}>
            <CorrectionSettings
              rules={onlineSettings.corrections ?? []}
              staff={staffAvailable ? staff.filter((x) => !staffIds.length || staffIds.includes(x.id)) : []}
              onChange={(corrections) => setOnlineSettings({ ...onlineSettings, corrections })}
            />
            <ServiceNotifications value={onlineSettings} onChange={setOnlineSettings} />
          </div>
        </div>
        {materialsStaffId && staff.find((member) => member.id === materialsStaffId) && (
          <StaffMaterialsDialog
            member={staff.find((member) => member.id === materialsStaffId)!}
            cards={techCards}
            products={products}
            initial={staffOverrides[materialsStaffId] ?? {}}
            onClose={() => setMaterialsStaffId(null)}
            onSave={(value) => {
              setStaffOverrides((current) => ({ ...current, [materialsStaffId]: value }));
              setMaterialsStaffId(null);
            }}
          />
        )}
        {error && (
          <p role="alert" className="shrink-0 rounded-xl bg-red-50 p-3 text-sm text-red-700">
            <LocalizedText value={error} />
          </p>
        )}
        {saving && (
          <p className="text-xs text-slate-500">
            <LocalizedText value={"ui.saving"} />
          </p>
        )}
        <div className="mt-2 shrink-0 border-t border-slate-100 pt-3.5">
          <Actions onClose={onClose} />
        </div>
      </form>
    </BusinessFormDialog>
  );
}
