import { type FormEvent } from "react";
import BusinessFormDialog from "../components/BusinessFormDialog";
import { BusinessField, BusinessInput, BusinessTextarea } from "../components/BusinessField";
import type { Warehouse } from "./products";
import LocalizedText from "@/features/locale/LocalizedText";
import { useCustomerText } from "@/features/locale/customerText";

export default function WarehouseDialog({
  initial,
  defaultBranchId = "",
  error,
  onClose,
  onSave,
}: {
  initial?: Warehouse;
  defaultBranchId?: string;
  error?: string;
  onClose: () => void;
  onSave: (warehouse: Warehouse) => void;
}) {
  const translateUi = useCustomerText();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    if (!name) return;
    onSave({
      id: initial?.id ?? crypto.randomUUID(),
      name,
      branchId: initial?.branchId || defaultBranchId,
      responsible: String(form.get("responsible") ?? "").trim(),
      address: String(form.get("address") ?? "").trim(),
      notes: String(form.get("notes") ?? "").trim(),
      typeName: initial?.typeName ?? "Filial anbarı",
      isDefault: initial?.isDefault ?? initial?.id === "wh_1",
    });
  }

  return (
    <BusinessFormDialog
      size="compact"
      title={initial ? translateUi("ui.editRepository") : translateUi("ui.addNewRepository")}
      description={translateUi("ui.storageStationOrCabinetShowcase")}
      error={error}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-4 text-xs font-normal">
        <BusinessField label={translateUi("ui.warehouseName")}>
          <BusinessInput
            name="name"
            required
            maxLength={120}
            autoFocus
            defaultValue={initial?.name}
            placeholder={translateUi("ui.eGMainWarehouseOrShowroomWarehouse")}
          />
        </BusinessField>
        <BusinessField label={translateUi("ui.responsiblePerson")}>
          <BusinessInput
            name="responsible"
            maxLength={100}
            defaultValue={initial?.responsible}
            placeholder={translateUi("ui.eGLeylaMammadova")}
          />
        </BusinessField>
        <BusinessField label={translateUi("ui.addressOrAreaOfResidence")}>
          <BusinessInput
            name="address"
            maxLength={160}
            defaultValue={initial?.address}
            placeholder={translateUi("ui.eGMainHall2ndFloor")}
          />
        </BusinessField>
        <BusinessField label={translateUi("ui.notes")}>
          <BusinessTextarea
            name="notes"
            maxLength={300}
            rows={3}
            defaultValue={initial?.notes}
            placeholder={translateUi("ui.warehousePurposeOrSpecialInstructions")}
          />
        </BusinessField>
        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 cursor-pointer rounded-xl bg-slate-100 px-4 font-medium text-slate-900 transition hover:bg-slate-200"
          >
            <LocalizedText value={"ui.cancel"} />
          </button>
          <button
            type="submit"
            className="min-h-11 cursor-pointer rounded-xl bg-brand-primary px-4 font-medium text-slate-900 transition hover:brightness-95"
          >
            {initial ? translateUi("ui.saveChanges") : translateUi("ui.saveTheWarehouse")}
          </button>
        </div>
      </form>
    </BusinessFormDialog>
  );
}
