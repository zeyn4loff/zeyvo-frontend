import { useCurrencySymbol } from "../finance/businessCurrency";
import { useState } from "react";
import { UsersRound } from "lucide-react";
import BusinessFormDialog from "../components/BusinessFormDialog";
import type { StaffMember } from "../staff/staff";
import StaffAvatar from "../staff/StaffAvatar";
import type { ServiceStaffOverride } from "./services";
import type { ServiceWorkPhoto } from "./services";
import ServiceStaffWorks from "./ServiceStaffWorks";
import LocalizedText from "@/features/locale/LocalizedText";
import { useCustomerText } from "@/features/locale/customerText";

type Props = {
  staff: StaffMember[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  overrides: Record<string, ServiceStaffOverride>;
  onOverridesChange: (value: Record<string, ServiceStaffOverride>) => void;
  onMaterials: (id: string) => void;
  workPhotos: ServiceWorkPhoto[];
  onWorkPhotosChange: (photos: ServiceWorkPhoto[]) => void;
};
export default function ServiceStaffEditor({
  staff,
  selectedIds,
  onChange,
  overrides,
  onOverridesChange,
  onMaterials,
  workPhotos,
  onWorkPhotosChange,
}: Props) {
  const translateUi = useCustomerText();
  const currencySign = useCurrencySymbol();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const active = staff.filter((member) => member.status === "active");
  const selected = selectedIds
    .map((id) => active.find((member) => member.id === id))
    .filter((member): member is StaffMember => !!member);
  const visible = active.filter((member) =>
    `${member.name} ${member.specialization}`.toLocaleLowerCase().includes(query.toLocaleLowerCase()),
  );
  function openPicker() {
    setDraft(selectedIds);
    setQuery("");
    setOpen(true);
  }
  function patch(id: string, field: "price" | "duration", text: string) {
    const next = { ...overrides[id] };
    if (text === "") delete next[field];
    else next[field] = Number(text);
    onOverridesChange({ ...overrides, [id]: next });
  }
  return (
    <div className="space-y-3.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-bold text-slate-900">
            <LocalizedText value={"ui.personnelPerformingThisService"} />
          </h3>
          <p className="text-[11px] text-slate-400">
            {selected.length
              ? `${selected.length} ${translateUi("ui.specialistsAssignedToThisService")}`
              : translateUi("ui.noMasterHasBeenAssignedToThe")}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={openPicker}
            className="h-8 rounded-xl bg-slate-900 px-3 font-bold text-white"
          >
            <LocalizedText value={"ui.selectSpecialist"} />
          </button>
          {!!selected.length && (
            <button
              type="button"
              onClick={() => onChange([])}
              className="h-8 rounded-xl border border-slate-200 px-2.5 text-slate-500"
            >
              <LocalizedText value={"ui.cleanUp"} />
            </button>
          )}
        </div>
      </div>
      {!selected.length ? (
        <div className="space-y-2.5 rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-7 text-center">
          <UsersRound className="mx-auto text-slate-400" size={24} />
          <strong className="block text-slate-800">
            <LocalizedText value={"ui.noTechnicianHasBeenAssignedYet"} />
          </strong>
          <p className="text-[11px] text-slate-400">
            <LocalizedText value={"ui.addTechniciansFromTheStaffWhoWill"} />
          </p>
          <button
            type="button"
            onClick={openPicker}
            className="h-9 rounded-xl bg-slate-900 px-3.5 font-bold text-white"
          >
            <LocalizedText value={"ui.addSpecialist"} />
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {selected.map((member) => (
            <article
              key={member.id}
              className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4"
            >
              <div className="flex min-w-0 items-center gap-3">
                <StaffAvatar member={member} className="size-11 shrink-0 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <strong className="block truncate text-sm text-slate-900">{member.name}</strong>
                  <p className="truncate text-[11px] text-slate-500">{member.specialization}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onChange(selectedIds.filter((id) => id !== member.id))}
                  aria-label={`${member.name} ${translateUi("ui.removeFromService")}`}
                  className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
                >
                  ×
                </button>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-3">
                <label className="min-w-0 space-y-1.5">
                  <span className="block text-[11px] font-semibold text-slate-500">
                    <LocalizedText value={"ui.customPrice"} />
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    placeholder={`0 ${currencySign}`}
                    value={overrides[member.id]?.price ?? ""}
                    onChange={(event) => patch(member.id, "price", event.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-semibold outline-none focus:border-slate-900"
                  />
                </label>
                <label className="min-w-0 space-y-1.5">
                  <span className="block text-[11px] font-semibold text-slate-500">
                    <LocalizedText value={"ui.individualDuration"} />
                  </span>
                  <input
                    type="number"
                    min="5"
                    step="5"
                    placeholder={translateUi("ui.45Min")}
                    value={overrides[member.id]?.duration ?? ""}
                    onChange={(event) => patch(member.id, "duration", event.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-semibold outline-none focus:border-slate-900"
                  />
                </label>
                <div className="col-span-2 min-w-0 space-y-1.5 sm:col-span-1">
                  <span className="block text-[11px] font-semibold text-slate-500">
                    <LocalizedText value={"ui.technologicalMap"} />
                  </span>
                  <button
                    type="button"
                    onClick={() => onMaterials(member.id)}
                    className="min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-left font-semibold text-slate-700 hover:border-slate-400"
                  >
                    {overrides[member.id]?.useCustomMaterials
                      ? translateUi("ui.personalMap")
                      : translateUi("ui.standardMap")}
                  </button>
                </div>
              </div>
              <div className="mt-3">
                <ServiceStaffWorks member={member} photos={workPhotos} onChange={onWorkPhotosChange} />
              </div>
            </article>
          ))}
          <p className="pt-1 text-[11px] text-slate-400">
            <LocalizedText value={"ui.ifCustomPriceOrDurationIsBlank"} />
          </p>
        </div>
      )}
      {open && (
        <BusinessFormDialog
          title={translateUi("ui.selectTheTeam")}
          description={translateUi("ui.techniciansWhoWillReceiveCustomersForThis")}
          onClose={() => setOpen(false)}
          size="medium"
          scrollContent
        >
          <div className="shrink-0 space-y-2.5 py-3">
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={translateUi("ui.searchByMasterNameOrPosition")}
              className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none"
            />
            <div className="flex justify-between gap-2 px-1 text-[11px]">
              <span className="text-slate-500">
                <LocalizedText value={"ui.selected"} /> {draft.length} {translateUi("ui.specialist2")}
              </span>
              <span className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setDraft(active.map((member) => member.id))}
                  className="font-semibold text-amber-800"
                >
                  <LocalizedText value={"ui.selectAll"} />
                </button>
                <button type="button" onClick={() => setDraft([])} className="text-slate-400">
                  <LocalizedText value={"ui.reset"} />
                </button>
              </span>
            </div>
          </div>
          <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto py-1">
            {visible.map((member) => (
              <label
                key={member.id}
                className="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5"
              >
                <span className="min-w-0">
                  <strong className="block truncate text-xs">{member.name}</strong>
                  <small className="text-[11px] text-slate-400">{member.specialization}</small>
                </span>
                <input
                  type="checkbox"
                  checked={draft.includes(member.id)}
                  onChange={() =>
                    setDraft(
                      draft.includes(member.id)
                        ? draft.filter((id) => id !== member.id)
                        : [...draft, member.id],
                    )
                  }
                  className="size-5 accent-slate-900"
                />
              </label>
            ))}
            {!visible.length && (
              <p className="py-8 text-center text-xs text-slate-400">
                <LocalizedText value={"ui.noMatchingSpecialistsFound"} />
              </p>
            )}
          </div>
          <div className="flex shrink-0 justify-end gap-2 border-t border-slate-100 pt-3">
            <button type="button" onClick={() => setOpen(false)} className="h-9 rounded-xl bg-slate-100 px-4">
              <LocalizedText value={"ui.cancel"} />
            </button>
            <button
              type="button"
              onClick={() => {
                onChange(draft);
                setOpen(false);
              }}
              className="h-9 rounded-xl bg-brand-primary px-4 font-bold"
            >
              <LocalizedText value={"ui.confirm2"} />
            </button>
          </div>
        </BusinessFormDialog>
      )}
    </div>
  );
}
