import { useState } from "react";
import { Box } from "lucide-react";
import BusinessFormDialog from "../components/BusinessFormDialog";
import type { Resource, ResourceCategory } from "../resources/resources";
import LocalizedText from "@/features/locale/LocalizedText";
import { useCustomerText } from "@/features/locale/customerText";

type Props = {
  resources: Resource[];
  categories: ResourceCategory[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
};
const typeNames = { chair: "Kreslo", room: "Kabinet", device: "Aparat" };
export default function ServiceResourceEditor({ resources, categories, selectedIds, onChange }: Props) {
  const translateUi = useCustomerText();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const selected = selectedIds
    .map((id) => resources.find((resource) => resource.id === id))
    .filter((resource): resource is Resource => !!resource);
  const visible = resources.filter(
    (resource) =>
      (category === "all" ||
        resource.categoryId === category ||
        (category === "uncategorized" && !categories.some((item) => item.id === resource.categoryId))) &&
      `${resource.name} ${resource.notes} ${categories.find((item) => item.id === resource.categoryId)?.name ?? ""}`
        .toLocaleLowerCase()
        .includes(query.toLocaleLowerCase()),
  );
  const categoryName = (resource: Resource) =>
    categories.find((item) => item.id === resource.categoryId)?.name ?? "Ümumi";
  function openPicker() {
    setDraft(selectedIds);
    setQuery("");
    setCategory("all");
    setOpen(true);
  }
  return (
    <div className="space-y-3.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-bold text-slate-900">
            <LocalizedText value={"ui.requiredResources"} />
          </h3>
          <p className="text-[11px] text-slate-400">
            {selected.length
              ? `${selected.length} ${translateUi("ui.resourcesAssigned")}`
              : translateUi("ui.cabinetsChairsAndApparatusRequiredForService")}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={openPicker}
            className="h-8 rounded-xl bg-slate-900 px-3 font-bold text-white"
          >
            <LocalizedText value={"ui.selectResource"} />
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
      <div className="flex items-start gap-2 rounded-xl border border-blue-200/70 bg-blue-50/60 p-3 text-[11px] text-blue-900">
        <span className="shrink-0 text-blue-600">ⓘ</span>
        <span>
          <LocalizedText value={"ui.theseResourcesAreReservedAsRequiredBy"} />
        </span>
      </div>
      {!selected.length ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50 px-4 py-8 text-center">
          <span className="mb-2 flex size-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-400">
            <Box size={20} />
          </span>
          <strong className="text-slate-700">
            <LocalizedText value={"ui.resourceNotAssigned"} />
          </strong>
          <p className="mt-0.5 max-w-xs text-[11px] text-slate-400">
            <LocalizedText value={"ui.ifAChairASpecialRoomOr"} />
          </p>
          <button
            type="button"
            onClick={openPicker}
            className="mt-3 h-8 rounded-xl bg-slate-900 px-3.5 font-bold text-white"
          >
            <LocalizedText value={"ui.selectResource"} />
          </button>
        </div>
      ) : (
        <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          {selected.map((resource) => (
            <div
              key={resource.id}
              className="flex items-center justify-between gap-3 p-3 hover:bg-slate-50/70"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500">
                  <Box size={16} />
                </span>
                <span className="min-w-0">
                  <strong className="block truncate text-xs text-slate-900">{resource.name}</strong>
                  <small className="block truncate text-[10px] text-slate-400">
                    {translateUi(typeNames[resource.type])} · {categoryName(resource)}
                  </small>
                </span>
              </div>
              <button
                type="button"
                onClick={() => onChange(selectedIds.filter((id) => id !== resource.id))}
                aria-label={`${resource.name} ${translateUi("ui.removeFromService")}`}
                className="shrink-0 rounded-lg border border-slate-200 px-2 py-1.5 text-slate-400 hover:border-red-200 hover:text-red-600"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
      {open && (
        <BusinessFormDialog
          title={translateUi("ui.selectResources")}
          description={translateUi("ui.roomsChairsAndEquipmentRequiredForThe")}
          onClose={() => setOpen(false)}
          size="medium"
          scrollContent
        >
          <div className="shrink-0 space-y-2.5 py-3">
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={translateUi("ui.searchByResourceNameOrModel")}
              className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none"
            />
            <div className="flex gap-1.5 overflow-x-auto pb-0.5">
              {[
                { id: "all", name: translateUi("ui.all"), count: resources.length },
                ...categories.map((item) => ({
                  id: item.id,
                  name: item.name,
                  count: resources.filter((resource) => resource.categoryId === item.id).length,
                })),
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCategory(item.id)}
                  className={`shrink-0 rounded-xl px-3 py-1 text-xs font-semibold ${category === item.id ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600"}`}
                >
                  {item.name} ({item.count})
                </button>
              ))}
            </div>
            <div className="flex justify-between gap-2 px-1 text-[11px]">
              <span className="text-slate-500">
                <LocalizedText value={"ui.selected"} /> {draft.length} {translateUi("ui.resource2")}
              </span>
              <span className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setDraft([...new Set([...draft, ...visible.map((resource) => resource.id)])])
                  }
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
            {visible.map((resource) => (
              <label
                key={resource.id}
                className="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Box size={20} className="shrink-0 text-slate-500" />
                  <span className="min-w-0">
                    <strong className="block truncate text-xs">{resource.name}</strong>
                    <small className="text-[10px] text-slate-400">
                      {translateUi(typeNames[resource.type])} · {categoryName(resource)}
                    </small>
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={draft.includes(resource.id)}
                  onChange={() =>
                    setDraft(
                      draft.includes(resource.id)
                        ? draft.filter((id) => id !== resource.id)
                        : [...draft, resource.id],
                    )
                  }
                  className="size-5 accent-slate-900"
                />
              </label>
            ))}
            {!visible.length && (
              <p className="py-8 text-center text-xs text-slate-400">
                <LocalizedText value={"ui.noResourceWasFoundInTheSelected"} />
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
