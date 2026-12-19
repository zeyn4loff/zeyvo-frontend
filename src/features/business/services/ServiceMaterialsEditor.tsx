import { useCurrencySymbol } from "../finance/businessCurrency";
import { useState } from "react";
import { Package } from "lucide-react";
import BusinessFormDialog from "../components/BusinessFormDialog";
import type { Product, TechCard } from "../products/products";
import type { ServiceMaterialItem } from "./services";
import { cardItems } from "./serviceMaterialItems";
import LocalizedText from "@/features/locale/LocalizedText";
import { useCustomerText } from "@/features/locale/customerText";

type Props = {
  cards: TechCard[];
  products: Product[];
  cardId: string;
  onCardChange: (id: string) => void;
  items: ServiceMaterialItem[];
  onItemsChange: (items: ServiceMaterialItem[]) => void;
};
export default function ServiceMaterialsEditor({
  cards,
  products,
  cardId,
  onCardChange,
  items,
  onItemsChange,
}: Props) {
  const translateUi = useCustomerText();
  const currencySign = useCurrencySymbol();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [draftId, setDraftId] = useState(cardId);
  const card = cards.find((item) => item.id === cardId);
  const findProduct = (id: string) =>
    products.find((product) => product.id.split("@")[0] === id.split("@")[0]);
  const filtered = cards.filter((item) =>
    `${item.name} ${item.note} ${(item.items ?? []).map((entry) => findProduct(entry.productId)?.name ?? "").join(" ")}`
      .toLocaleLowerCase()
      .includes(query.toLocaleLowerCase()),
  );
  const cost = (entries: ServiceMaterialItem[]) =>
    entries.reduce((sum, item) => sum + (findProduct(item.productId)?.cost ?? 0) * item.quantity, 0);
  function openPicker() {
    setDraftId(cardId);
    setQuery("");
    setOpen(true);
  }
  function apply() {
    onCardChange(draftId);
    onItemsChange(cardItems(cards.find((item) => item.id === draftId)));
    setOpen(false);
  }
  function clear() {
    onCardChange("");
    onItemsChange([]);
  }
  function patch(id: string, quantity: number) {
    onItemsChange(
      items.map((item) => (item.productId === id ? { ...item, quantity: Math.max(0.01, quantity) } : item)),
    );
  }
  return (
    <div className="space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-slate-900">
              <LocalizedText value={"ui.baseProcedureCard"} />
            </h3>
            <span className="rounded-md border border-amber-200/60 bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
              <LocalizedText value={"ui.generalStandard"} />
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            {card && items.length
              ? `«${card.name}» — ${items.length} ${translateUi("ui.materialsAssigned")}`
              : translateUi("ui.standardWarehouseConsumptionPerServiceItIs")}
          </p>
        </div>
        {!!items.length && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={openPicker}
              className="h-8 rounded-xl bg-slate-900 px-3 font-bold text-white"
            >
              <LocalizedText value={"ui.changeCard"} />
            </button>
            <button
              type="button"
              onClick={clear}
              className="h-8 rounded-xl border border-slate-200 px-2.5 text-slate-500"
            >
              <LocalizedText value={"ui.cleanUp"} />
            </button>
          </div>
        )}
      </div>
      {!items.length ? (
        <div className="flex flex-col items-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50 px-4 py-10 text-center">
          <span className="mb-2.5 flex size-10 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-400">
            <Package size={20} />
          </span>
          <strong className="text-slate-800">
            <LocalizedText value={"ui.noBaseProcedureCardAssigned"} />
          </strong>
          <p className="mt-0.5 max-w-xs text-[11px] text-slate-400">
            <LocalizedText value={"ui.selectTheStandardConsumptionRateForThe"} />
          </p>
          <button
            type="button"
            onClick={openPicker}
            className="mt-3.5 rounded-xl bg-brand-primary px-4 py-2 font-bold text-slate-900"
          >
            <LocalizedText value={"ui.selectATechnologyCard"} />
          </button>
        </div>
      ) : (
        <>
          <div className="flex min-w-0 items-center justify-between gap-3 rounded-2xl border border-brand-primary bg-brand-primary/10 p-3.5">
            <div className="min-w-0">
              <strong className="block truncate">«{card?.name ?? translateUi("ui.standardCard2")}»</strong>
              <span className="text-[11px] text-slate-500">
                {items.length} <LocalizedText value={"ui.materialCostPrice"} /> {cost(items).toFixed(2)}{" "}
                {currencySign}
              </span>
            </div>
            <button
              type="button"
              onClick={openPicker}
              className="shrink-0 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-bold"
            >
              <LocalizedText value={"ui.change"} />
            </button>
          </div>
          <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200">
            {items.map((item) => {
              const product = findProduct(item.productId);
              return (
                <div
                  key={item.productId}
                  className="flex min-w-0 flex-wrap items-center justify-between gap-2 p-3"
                >
                  <div className="min-w-0">
                    <strong className="block truncate">{product?.name ?? translateUi("ui.product2")}</strong>
                    <small className="text-[10px] text-slate-400">
                      {(product?.cost ?? 0).toFixed(2)} {currencySign} /{" "}
                      {product?.unit ?? translateUi("ui.pcs")}
                    </small>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => patch(item.productId, item.quantity - 1)}
                      className="size-8 rounded-lg bg-slate-50"
                    >
                      −
                    </button>
                    <input
                      aria-label={`${product?.name ?? translateUi("ui.product2")} ${translateUi("ui.quantity")}`}
                      type="number"
                      min="0.01"
                      step="any"
                      value={item.quantity}
                      onChange={(event) => patch(item.productId, Number(event.target.value))}
                      className="h-8 w-14 rounded-lg border border-slate-200 text-center"
                    />
                    <button
                      type="button"
                      onClick={() => patch(item.productId, item.quantity + 1)}
                      className="size-8 rounded-lg bg-slate-50"
                    >
                      +
                    </button>
                    <span className="w-12 text-right font-bold">
                      {((product?.cost ?? 0) * item.quantity).toFixed(2)} {currencySign}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onItemsChange(items.filter((entry) => entry.productId !== item.productId))
                      }
                      aria-label={`${product?.name ?? translateUi("ui.product2")} ${translateUi("ui.delete")}`}
                      className="rounded-lg border border-slate-200 px-2 py-1.5 text-slate-400"
                    >
                      ×
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex justify-between rounded-2xl border border-slate-200 bg-slate-50 p-3 font-semibold">
            <span>
              <LocalizedText value={"ui.totalCostOfMaterials"} />
            </span>
            <strong>
              {cost(items).toFixed(2)} {currencySign}
            </strong>
          </div>
        </>
      )}
      {open && (
        <BusinessFormDialog
          title={translateUi("ui.technologyCardSelection")}
          description={translateUi("ui.baseStandardCostMapForTheService")}
          onClose={() => setOpen(false)}
          size="stock"
          scrollContent
        >
          <div className="shrink-0 space-y-2.5 py-3">
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={translateUi("ui.searchByTechnologyCardNameOrContent")}
              className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs"
            />
            <p className="px-1 text-[11px] text-slate-500">
              <LocalizedText value={"ui.availableCards"} /> {filtered.length}
            </p>
          </div>
          <div className="min-h-0 flex-1 space-y-2 overflow-y-auto py-1">
            {filtered.map((item) => {
              const entries = cardItems(item);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setDraftId(item.id)}
                  className={`w-full rounded-2xl border-2 p-3 text-left ${draftId === item.id ? "border-amber-400 bg-amber-50/30" : "border-slate-100"}`}
                >
                  <span className="flex min-w-0 items-center justify-between gap-2">
                    <strong className="min-w-0 truncate">{item.name}</strong>
                    <span className="shrink-0 text-[11px]">
                      {entries.length} {translateUi("ui.materials2")} · {cost(entries).toFixed(2)}{" "}
                      {currencySign}
                    </span>
                  </span>
                  {item.note && <small className="mt-1 block truncate text-slate-500">{item.note}</small>}
                </button>
              );
            })}
            {!filtered.length && (
              <p className="py-8 text-center text-slate-400">
                {query
                  ? translateUi("ui.noTechnologyCardMatchingTheSearchWas")
                  : translateUi("ui.noTechCardsHaveBeenCreatedYet")}
              </p>
            )}
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <span className="min-w-0 truncate text-slate-500">
              <LocalizedText value={"ui.selected"} />{" "}
              <strong className="text-slate-900">
                {cards.find((item) => item.id === draftId)?.name ?? translateUi("ui.notSelected")}
              </strong>
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="h-9 rounded-xl bg-slate-100 px-4"
              >
                <LocalizedText value={"ui.cancel"} />
              </button>
              <button
                type="button"
                onClick={apply}
                className="h-9 rounded-xl bg-brand-primary px-4 font-bold"
              >
                <LocalizedText value={"ui.confirm2"} />
              </button>
            </div>
          </div>
        </BusinessFormDialog>
      )}
    </div>
  );
}
