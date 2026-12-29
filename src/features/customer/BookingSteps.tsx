import EmptyState from "../../components/common/EmptyState";
import { groupServices, type Service, type Specialist } from "@/features/marketplace/data";
import { formatPhone } from "./formatPhone";
import { useCustomerText } from "@/features/locale/customerText";
import { countryFlagUrl } from "@/features/locale/language";

export function BookingServiceStep({
  services,
  selected,
  onSelect,
}: {
  services: Service[];
  selected?: number;
  onSelect: (id: number) => void;
}) {
  const ct = useCustomerText();
  if (!services.length)
    return (
      <EmptyState
        title={ct("ui.noServicesFound2")}
        description={ct("ui.thisVenueHasNotAddedServicesYet")}
        compact
      />
    );
  return (
    <fieldset className="min-w-0">
      <legend className="mb-3 text-base font-bold">{ct("booking.selectService")}</legend>
      <div className="space-y-2">
        {groupServices(services).map((group) => (
          <div key={group.name || "all"}>
            {group.name && <h3 className="mb-2 mt-4 text-xs font-semibold text-slate-500">{group.name}</h3>}
            {group.services.map((item) => (
              <label
                key={item.id}
                className={`mb-2 flex min-w-0 cursor-pointer items-center gap-3 rounded-2xl border p-3 transition-colors ${selected === item.id ? "border-slate-900 bg-brand-primary/20" : "border-slate-200 hover:border-slate-400"}`}
              >
                <input
                  type="radio"
                  name="booking-service"
                  checked={selected === item.id}
                  onChange={() => onSelect(item.id)}
                  className="size-4 shrink-0 accent-slate-900"
                />
                <span className="min-w-0 flex-1">
                  <strong className="block break-words text-sm">{item.name}</strong>
                  <span className="text-xs text-slate-500">
                    {item.duration.replace(/dəq$/, ct("ui.min5"))}
                  </span>
                </span>
                <strong className="shrink-0 text-sm">{item.price} ₼</strong>
              </label>
            ))}
          </div>
        ))}
      </div>
    </fieldset>
  );
}

export function BookingMasterStep({
  specialists,
  selected,
  onSelect,
}: {
  specialists: Specialist[];
  selected: Specialist | null;
  onSelect: (specialist: Specialist | null) => void;
}) {
  const ct = useCustomerText();
  return (
    <fieldset className="min-w-0">
      <legend className="mb-3 text-base font-bold">{ct("booking.selectStaff")}</legend>
      <div className="space-y-2">
        {[null, ...specialists].map((specialist) => {
          const active = selected?.id === specialist?.id;
          return (
            <label
              key={specialist?.id ?? "any"}
              className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-3 transition-colors ${active ? "border-slate-900 bg-brand-primary/20" : "border-slate-200 hover:border-slate-400"}`}
            >
              <input
                type="radio"
                name="booking-specialist"
                checked={active}
                onChange={() => onSelect(specialist)}
                className="size-4 shrink-0 accent-slate-900"
              />
              <span
                className="relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-full bg-slate-100 text-sm font-bold"
                aria-hidden="true"
              >
                <span className="absolute">{specialist?.name.charAt(0) || "★"}</span>
                {specialist?.photo && (
                  <img
                    key={specialist.photo}
                    src={specialist.photo}
                    alt=""
                    onError={(event) => {
                      event.currentTarget.hidden = true;
                    }}
                    className="absolute inset-0 z-10 size-full bg-white object-cover"
                  />
                )}
              </span>
              <span className="min-w-0">
                <strong className="block text-sm">{specialist?.name ?? ct("booking.any")}</strong>
                <span className="text-xs text-slate-500">
                  {specialist?.title ?? ct("booking.firstAvailable")}
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

interface BookingDay {
  value: string;
  label: string;
}

export function BookingTimeStep({
  dates,
  bookableDates,
  slots,
  availableSlots,
  date,
  time,
  loading,
  onDate,
  onTime,
}: {
  dates: BookingDay[];
  bookableDates: BookingDay[];
  slots: string[];
  availableSlots: string[];
  date: string;
  time: string;
  loading?: boolean;
  onDate: (date: string) => void;
  onTime: (time: string) => void;
}) {
  const ct = useCustomerText();
  return (
    <fieldset className="min-w-0">
      <legend className="mb-3 text-base font-bold">{ct("booking.selectTime")}</legend>
      <p className="mb-3 text-xs text-slate-500">{ct("booking.timeHint")}</p>
      <div className="flex flex-wrap gap-2 pb-3 sm:flex-nowrap sm:overflow-x-auto">
        {dates.map((day, index) => (
          <button
            key={day.value}
            type="button"
            disabled={!bookableDates.some((item) => item.value === day.value)}
            aria-pressed={date === day.value}
            onClick={() => onDate(day.value)}
            className={`min-h-11 max-sm:flex-1 ${index > 1 ? "max-sm:hidden" : ""} shrink-0 cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-40 ${date === day.value ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200"}`}
          >
            {index === 0 ? ct("ui.today2") : index === 1 ? ct("ui.tomorrow2") : day.label}
          </button>
        ))}
        {dates.length > 2 && (
          <select
            aria-label={ct("ui.chooseADate")}
            className="min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 text-base sm:hidden"
            value={date || ""}
            onChange={(e) => onDate(e.target.value)}
          >
            <option disabled value="">
              {ct("ui.chooseADate")}
            </option>
            {dates.map((day) => (
              <option
                key={day.value}
                value={day.value}
                disabled={!bookableDates.some((item) => item.value === day.value)}
              >
                {day.value.split("-").reverse().join(".")}
              </option>
            ))}
          </select>
        )}
      </div>
      {date && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {slots.map((slot) => (
            <button
              key={slot}
              type="button"
              disabled={!availableSlots.includes(slot)}
              aria-pressed={time === slot}
              onClick={() => onTime(slot)}
              className={`min-h-11 cursor-pointer rounded-xl border px-2 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40 ${time === slot ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200"}`}
            >
              {slot}
            </button>
          ))}
        </div>
      )}
      {!bookableDates.length && <EmptyState title={ct("booking.empty")} compact className="mt-3" />}
      {date && !loading && !availableSlots.length && (
        <EmptyState
          title={ct("booking.noSlots")}
          description={ct("booking.anotherDay")}
          compact
          className="mt-3"
        />
      )}
    </fieldset>
  );
}

export function BookingContactStep({
  service,
  minutes,
  price,
  specialist,
  date,
  time,
  name,
  phone,
  signedIn,
  onName,
  onPhone,
}: {
  service: string;
  minutes?: number;
  price: number;
  specialist: string;
  date: string;
  time: string;
  name: string;
  phone: string;
  signedIn: boolean;
  onName: (value: string) => void;
  onPhone: (value: string) => void;
}) {
  const ct = useCustomerText();
  const [hour, minute] = time.split(":").map(Number);
  const end =
    minutes && time ? new Date(Date.UTC(2000, 0, 1, hour, minute + minutes)).toISOString().slice(11, 16) : "";
  const displayDate = date ? date.split("-").reverse().join(".") : "";
  return (
    <fieldset className="min-w-0 space-y-4">
      <legend className="mb-3 text-base font-bold">{ct("booking.contact")}</legend>
      <dl className="grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-3 sm:p-4 text-sm [overflow-wrap:anywhere]">
        <div>
          <dt className="text-xs text-slate-500">{ct("booking.service")}</dt>
          <dd className="font-semibold">{service}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">{ct("booking.staff")}</dt>
          <dd className="font-semibold">{specialist}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">{ct("ui.date3")}</dt>
          <dd className="font-semibold">{displayDate}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">{ct("ui.time2")}</dt>
          <dd className="font-semibold">
            {time}
            {end && (
              <>
                {" "}
                – {end}
                <span className="block text-xs font-medium text-slate-600">
                  {minutes} {ct("ui.min5")}
                </span>
              </>
            )}
          </dd>
        </div>
        <div className="col-span-2 flex items-center justify-between gap-2 border-t border-slate-200 pt-2">
          <dt className="text-xs text-slate-500">{ct("booking.price")}</dt>
          <dd className="text-base font-bold">{price} ₼</dd>
        </div>
      </dl>
      {!signedIn && (
        <>
          <label className="block space-y-1 text-sm font-semibold">
            {ct("booking.fullName")}
            <input
              autoComplete="name"
              maxLength={120}
              value={name}
              onChange={(event) => onName(event.target.value)}
              placeholder={ct("booking.fullName")}
              className="h-12 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal outline-none focus:border-brand-primary"
            />
          </label>
          <label className="block space-y-1 text-sm font-semibold">
            {ct("booking.phone")}
            <span className="flex h-12 overflow-hidden rounded-xl border border-slate-200 focus-within:border-brand-primary">
              <span className="flex shrink-0 items-center gap-2 border-r border-slate-200 bg-slate-50 px-3 text-sm font-bold">
                <img src={countryFlagUrl("AZ")} alt="" className="h-3.5 w-5 object-contain" />
                +994
              </span>
              <input
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                value={phone}
                onChange={(event) => onPhone(formatPhone(event.target.value))}
                placeholder="(50) 000-00-00"
                className="min-w-0 flex-1 px-3 text-sm font-normal outline-none"
              />
            </span>
          </label>
        </>
      )}
      <p className="text-xs text-slate-500">{ct("booking.pending")}</p>
    </fieldset>
  );
}
