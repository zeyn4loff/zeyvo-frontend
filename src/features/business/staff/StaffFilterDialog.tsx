import BusinessFormDialog from "../components/BusinessFormDialog";
import type { StaffRole } from "./staff";
import { emptyStaffFilters, type StaffFilters } from "./staffFilters";
import LocalizedText from "@/features/locale/LocalizedText";
import { useCustomerText } from "@/features/locale/customerText";

type Props = {
  filters: StaffFilters;
  roles: StaffRole[];
  onChange: (filters: StaffFilters) => void;
  onClose: () => void;
};
const selectClass =
  "mt-1 min-h-11 w-full min-w-0 cursor-pointer rounded-xl border border-slate-200 bg-white px-3 text-sm";

export default function StaffFilterDialog({ filters, roles, onChange, onClose }: Props) {
  const translateUi = useCustomerText();
  function change<K extends keyof StaffFilters>(key: K, value: StaffFilters[K]) {
    onChange({ ...filters, [key]: value });
  }
  return (
    <BusinessFormDialog title={translateUi("ui.filterMasters")} onClose={onClose} size="medium">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="min-w-0 text-sm font-semibold">
          <LocalizedText value={"ui.position"} />
          <select
            className={selectClass}
            value={filters.role}
            onChange={(event) => change("role", event.target.value)}
          >
            <option value="all">{translateUi("ui.allPositions")}</option>
            {roles.map((role) => (
              <option key={role.id} value={role.id}>
                {role.name}
              </option>
            ))}
          </select>
        </label>
        <label className="min-w-0 text-sm font-semibold">
          <LocalizedText value={"ui.status3"} />
          <select
            className={selectClass}
            value={filters.status}
            onChange={(event) => change("status", event.target.value as StaffFilters["status"])}
          >
            <option value="all">{translateUi("ui.allStatuses")}</option>
            <option value="active">{translateUi("ui.active2")}</option>
            <option value="vacation">{translateUi("ui.vacation")}</option>
            <option value="inactive">{translateUi("ui.inactive")}</option>
            <option value="dismissed">{translateUi("ui.leftTheJob")}</option>
          </select>
        </label>
        <label className="min-w-0 text-sm font-semibold">
          <LocalizedText value={"ui.todaySQueue"} />
          <select
            className={selectClass}
            value={filters.shift}
            onChange={(event) => change("shift", event.target.value as StaffFilters["shift"])}
          >
            <option value="all">{translateUi("ui.all")}</option>
            <option value="working">{translateUi("ui.thoseInTheQueue")}</option>
          </select>
        </label>
        <label className="min-w-0 text-sm font-semibold sm:col-span-2">
          <LocalizedText value={"ui.onlineBooking"} />
          <select
            className={selectClass}
            value={filters.online}
            onChange={(event) => change("online", event.target.value as StaffFilters["online"])}
          >
            <option value="all">{translateUi("ui.all")}</option>
            <option value="online">{translateUi("ui.onlineAppointmentsAreEnabled")}</option>
          </select>
        </label>
      </div>
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={() => onChange(emptyStaffFilters)}
          className="min-h-11 cursor-pointer rounded-xl bg-slate-100 px-4 text-sm font-bold"
        >
          <LocalizedText value={"ui.resetFilters"} />
        </button>
        <button
          type="button"
          onClick={onClose}
          className="min-h-11 cursor-pointer rounded-xl bg-brand-primary px-5 text-sm font-bold"
        >
          <LocalizedText value={"ui.showResults"} />
        </button>
      </div>
    </BusinessFormDialog>
  );
}
