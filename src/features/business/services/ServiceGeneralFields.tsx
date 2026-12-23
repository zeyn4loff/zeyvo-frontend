import { useCurrencySymbol } from "../finance/businessCurrency";
import { useState, type ReactNode } from "react";
import { Layers3, UserRound, UsersRound } from "lucide-react";
import { businessControlClass, businessLabelClass } from "../components/BusinessField";
import {
  genderLabels,
  type PriceType,
  type Service,
  type ServiceCategory,
  type ServiceGender,
} from "./services";
import LocalizedText from "@/features/locale/LocalizedText";
import { useCustomerText } from "@/features/locale/customerText";

type Props = {
  initial?: Service;
  categories: ServiceCategory[];
  defaultCategoryId: string;
  format: "individual" | "group";
  onFormatChange: (value: "individual" | "group") => void;
  gender: ServiceGender;
  onGenderChange: (value: ServiceGender) => void;
  priceType: PriceType;
  onPriceTypeChange: (value: PriceType) => void;
  isCombo: boolean;
  onComboChange: (value: boolean) => void;
  comboContent: ReactNode;
};

function Options<T extends string>({
  value,
  options,
  onChange,
  columns,
}: {
  value: T;
  options: { value: T; label: string; icon?: ReactNode }[];
  onChange: (value: T) => void;
  columns: 2 | 3 | 4;
}) {
  return (
    <div
      role="group"
      className={`grid gap-2 ${columns === 4 ? "grid-cols-2 sm:grid-cols-4" : columns === 3 ? "grid-cols-3" : "grid-cols-2"}`}
    >
      {options.map((option) => (
        <button
          type="button"
          key={option.value}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={`flex min-h-11 sm:min-h-9 min-w-0 flex-wrap [overflow-wrap:anywhere] cursor-pointer items-center justify-center gap-1 rounded-xl border px-1 py-2 text-[11px] transition active:scale-[.98] sm:gap-1.5 sm:px-2 sm:text-xs ${value === option.value ? "border-slate-900 bg-white font-bold text-slate-900 shadow-xs" : "border-slate-200 bg-transparent font-medium text-slate-600 hover:bg-white"}`}
        >
          {option.icon}
          <LocalizedText value={option.label} />
        </button>
      ))}
    </div>
  );
}

function NumberField({
  label,
  name,
  value,
  min,
  max,
  step = 1,
  presets,
  unit = "dəq",
  onChange,
}: {
  label: string;
  name: string;
  value: number;
  min: number;
  max?: number;
  step?: number;
  presets?: number[];
  unit?: string;
  onChange: (value: number) => void;
}) {
  const translateUi = useCustomerText();
  const update = (next: number) => onChange(Math.min(max ?? Number.MAX_SAFE_INTEGER, Math.max(min, next)));
  return (
    <div className="min-w-0">
      <label htmlFor={name} className={`${businessLabelClass} mb-1.5`}>
        <LocalizedText value={label} />
      </label>
      <div className="flex min-w-0 items-center gap-1.5">
        <button
          type="button"
          aria-label={`${translateUi(label)} ${translateUi("ui.decrease")}`}
          onClick={() => update(value - step)}
          className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-base font-bold text-slate-700 hover:bg-slate-100"
        >
          −
        </button>
        <div className="relative min-w-0 flex-1">
          <input
            id={name}
            data-guide={name === "duration" ? "services.duration" : undefined}
            name={name}
            type="number"
            min={min}
            max={max}
            step={name === "duration" ? 5 : step}
            value={value}
            onChange={(event) => update(Number(event.target.value))}
            className={`h-9 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-2 text-center text-xs font-bold text-slate-900 outline-none focus:border-slate-900 focus:ring-2 focus:ring-brand-primary/40 ${unit ? "pr-9" : ""}`}
          />
          {unit && (
            <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-[11px] font-semibold text-slate-400">
              <LocalizedText value={unit} />
            </span>
          )}
        </div>
        <button
          type="button"
          aria-label={`${translateUi(label)} ${translateUi("ui.increase")}`}
          onClick={() => update(value + step)}
          className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-base font-bold text-slate-700 hover:bg-slate-100"
        >
          +
        </button>
      </div>
      {presets && (
        <div className="mt-2 grid grid-cols-6 gap-1">
          {presets.map((preset) => (
            <button
              key={preset}
              type="button"
              aria-pressed={value === preset}
              onClick={() => update(preset)}
              className={`h-6 cursor-pointer rounded-lg border text-[10px] font-semibold transition ${value === preset ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-600 hover:border-slate-400"}`}
            >
              {preset}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ServiceGeneralFields({
  initial,
  categories,
  defaultCategoryId,
  format,
  onFormatChange,
  gender,
  onGenderChange,
  priceType,
  onPriceTypeChange,
  isCombo,
  onComboChange,
  comboContent,
}: Props) {
  const translateUi = useCustomerText();
  const currencySign = useCurrencySymbol();
  const [duration, setDuration] = useState(initial?.duration ?? 45);
  const [breakTime, setBreakTime] = useState((initial?.breakTime ?? 0) + (initial?.bufferTime ?? 0));
  const [capacity, setCapacity] = useState(initial?.capacity && initial.capacity > 1 ? initial.capacity : 6);
  const field = businessControlClass;
  return (
    <div className="space-y-4">
      <label className={businessLabelClass}>
        <LocalizedText value={"ui.serviceName2"} />
        <input
          data-guide="services.name"
          name="name"
          required
          maxLength={120}
          defaultValue={initial?.name}
          placeholder={translateUi("ui.eGMenSHaircutStyling")}
          className={field}
        />
      </label>
      <label className={businessLabelClass}>
        <LocalizedText value={"ui.category2"} />{" "}
        <span className="block text-[11px] font-normal text-slate-400 sm:float-right sm:inline">
          <LocalizedText value={"ui.optionalIfLeftBlankItRemainsUncategorized"} />
        </span>
        <select name="categoryId" defaultValue={initial?.categoryId ?? defaultCategoryId} className={field}>
          <option value="">{translateUi("ui.uncategorized")}</option>
          {categories.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
      <section className="space-y-2">
        <h3 className="text-xs font-medium text-slate-700">
          <LocalizedText value={"ui.forWhomAudience"} />
        </h3>
        <Options
          value={gender}
          options={(Object.keys(genderLabels) as ServiceGender[]).map((value) => ({
            value,
            label: genderLabels[value],
          }))}
          onChange={onGenderChange}
          columns={4}
        />
      </section>
      <section className="space-y-3">
        <div className="space-y-2">
          <h3 className="text-xs font-medium text-slate-700">
            <LocalizedText value={"ui.serviceTypeFormat"} />
          </h3>
          <Options
            value={format}
            options={[
              { value: "individual", label: "Fərdi xidmət", icon: <UserRound size={16} /> },
              { value: "group", label: "Qrup xidməti", icon: <UsersRound size={16} /> },
            ]}
            onChange={onFormatChange}
            columns={2}
          />
          {format === "group" ? (
            <div className="space-y-2 rounded-2xl border border-purple-200 bg-purple-50/60 p-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <strong className="text-xs text-purple-950">
                    <LocalizedText value={"ui.maximumNumberOfParticipantsGroupCapacity"} />
                  </strong>
                  <p className="text-[11px] text-purple-700">
                    <LocalizedText value={"ui.maximumNumberOfCustomersThatCanBe"} />
                  </p>
                </div>
                <div className="w-36">
                  <NumberField
                    label=""
                    name="capacity"
                    value={capacity}
                    min={2}
                    max={100}
                    unit=""
                    onChange={(next) => setCapacity(Math.min(100, next))}
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-semibold text-purple-600">
                  <LocalizedText value={"ui.ready"} />
                </span>
                {[4, 6, 8, 10, 15, 20].map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setCapacity(count)}
                    className="cursor-pointer rounded-md border border-purple-200 bg-white px-2 py-1 text-[10px] font-semibold text-purple-800 hover:bg-purple-100"
                  >
                    {count} <LocalizedText value={"ui.persons"} />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <input name="capacity" type="hidden" value="1" />
          )}
        </div>
        <div className="space-y-3 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-3.5">
          <label className="flex cursor-pointer items-center justify-between gap-3">
            <span className="flex items-center gap-2.5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
                <Layers3 size={16} />
              </span>
              <span>
                <strong className="block text-xs text-indigo-950">
                  <LocalizedText value={"ui.comprehensivePackageService"} />
                </strong>
                <span className="text-[11px] text-indigo-700">
                  <LocalizedText value={"ui.combineServicesIntoOnePackageForIndividuals"} />
                </span>
              </span>
            </span>
            <span className="relative inline-flex shrink-0 items-center">
              <input
                type="checkbox"
                checked={isCombo}
                onChange={(event) => onComboChange(event.target.checked)}
                className="peer sr-only"
              />
              <span
                aria-hidden="true"
                className="h-6 w-11 rounded-full bg-slate-200 transition-colors peer-checked:bg-indigo-600 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-indigo-600 after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow-sm after:transition-transform peer-checked:after:translate-x-5"
              />
            </span>
          </label>
          {isCombo && <div className="space-y-3 border-t border-indigo-100 pt-3">{comboContent}</div>}
        </div>
      </section>
      <section className="space-y-3 rounded-2xl border border-slate-100 bg-slate-50/80 p-3.5">
        <h3 className="text-xs font-medium text-slate-700">
          <LocalizedText value={"ui.priceType"} />
        </h3>
        <Options
          value={priceType}
          options={[
            { value: "fixed", label: "Sabit" },
            { value: "from", label: "Başlanğıc (+)" },
            { value: "range", label: "Aralıq (Min-Maks)" },
          ]}
          onChange={onPriceTypeChange}
          columns={3}
        />
        <div className="grid gap-3 pt-1 sm:grid-cols-2">
          <label className={businessLabelClass}>
            {translateUi(
              priceType === "from"
                ? "ui.startingPrice"
                : priceType === "range"
                  ? "ui.minimumPrice"
                  : "ui.servicePrice2",
            )}{" "}
            ({currencySign}) *
            <input
              data-guide="services.price"
              name="price"
              type="number"
              min="0"
              step="0.5"
              required
              placeholder="0.00"
              defaultValue={initial?.price ?? 0}
              className={`${field} min-h-10 bg-white font-bold`}
            />
          </label>
          {priceType === "range" ? (
            <label className={businessLabelClass}>
              {translateUi("ui.maximumPrice2")} ({currencySign}) *
              <input
                name="priceMax"
                type="number"
                min="0"
                step="0.5"
                required
                placeholder="0.00"
                defaultValue={initial?.priceMax ?? 0}
                className={`${field} min-h-10 bg-white font-bold`}
              />
            </label>
          ) : (
            <input name="priceMax" type="hidden" value="0" />
          )}
        </div>
      </section>
      <section className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-xs font-bold text-slate-800">
              <LocalizedText value={"ui.serviceTimeAndBreak"} />
            </h3>
            <span className="text-[11px] text-slate-400">
              <LocalizedText value={"ui.forScheduleAndBooking"} />
            </span>
          </div>
          <span className="rounded-xl border border-brand-primary bg-brand-primary/40 px-2.5 py-1 text-xs font-bold text-slate-900">
            <LocalizedText value={"ui.total"} /> {duration + breakTime} <LocalizedText value={"ui.min5"} />
          </span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
          <NumberField
            label={translateUi("ui.leaseTerm")}
            name="duration"
            value={duration}
            min={5}
            max={720}
            step={15}
            presets={[15, 30, 45, 60, 90, 120]}
            onChange={setDuration}
          />
          <NumberField
            label={translateUi("ui.breakCleaningBuffer")}
            name="breakTime"
            value={breakTime}
            min={0}
            max={180}
            step={5}
            presets={[0, 5, 10, 15, 20, 30]}
            onChange={setBreakTime}
          />
        </div>
        <input name="bufferTime" type="hidden" value="0" />
      </section>
      <label className={businessLabelClass}>
        <LocalizedText value={"ui.descriptionOrNotesOptional"} />
        <textarea
          name="description"
          maxLength={500}
          rows={3}
          placeholder={translateUi("ui.additionalInformationAboutTheServiceProceduralRules")}
          defaultValue={initial?.description}
          className={`${field} py-3`}
        />
      </label>
    </div>
  );
}
