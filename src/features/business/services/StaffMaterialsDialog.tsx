import { useCurrencySymbol } from "../finance/businessCurrency";
import { useState } from "react";
import BusinessFormDialog from "../components/BusinessFormDialog";
import type { Product, TechCard } from "../products/products";
import type { StaffMember } from "../staff/staff";
import type { ServiceMaterialItem, ServiceStaffOverride } from "./services";
import { cardItems } from "./serviceMaterialItems";
import LocalizedText from "@/features/locale/LocalizedText";
import { useCustomerText } from "@/features/locale/customerText";

type Props = {
  member: StaffMember;
  cards: TechCard[];
  products: Product[];
  initial: ServiceStaffOverride;
  onClose: () => void;
  onSave: (value: ServiceStaffOverride) => void;
};
export default function StaffMaterialsDialog({ member, cards, products, initial, onClose, onSave }: Props) {
  const translateUi = useCustomerText();
  const currencySign = useCurrencySymbol();
  const [custom, setCustom] = useState(initial.useCustomMaterials ?? false);
  const [cardId, setCardId] = useState(initial.techCardId ?? "");
  const [items, setItems] = useState<ServiceMaterialItem[]>(
    initial.materials ?? cardItems(cards.find((card) => card.id === initial.techCardId)),
  );
  const [query, setQuery] = useState("");
  const visible = cards.filter((card) =>
    `${card.name} ${card.note} ${cardItems(card)
      .map((item) => products.find((product) => product.id === item.productId)?.name ?? "")
      .join(" ")}`
      .toLocaleLowerCase()
      .includes(query.toLocaleLowerCase()),
  );
  const cost = (material: ServiceMaterialItem[]) =>
    material.reduce(
      (sum, item) =>
        sum + (products.find((product) => product.id === item.productId)?.cost ?? 0) * item.quantity,
      0,
    );
  function choose(card: TechCard) {
    setCardId(card.id);
    setItems(cardItems(card));
  }
  function quantity(productId: string, next: number) {
    setItems(
      items.map((item) =>
        item.productId === productId ? { ...item, quantity: Math.max(0.01, next) } : item,
      ),
    );
  }
  return (
    <BusinessFormDialog
      title={`${member.name} — ${translateUi("ui.individualServiceRecipe")}`}
      description={`${member.specialization} ${translateUi("ui.customMaterialUsage")}`}
      onClose={onClose}
      size="stock"
      scrollContent
    >
      <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto py-3 text-xs">
        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3">
          <span className="min-w-0">
            <strong className="block text-slate-900">
              <LocalizedText value={"ui.individualMaterialConsumptionShouldBeDetermined"} />
            </strong>
            <span className="text-[11px] text-slate-400">
              <LocalizedText value={"ui.whenDisabledTheServiceSGeneralMaterials"} />
            </span>
          </span>
          <span className="relative inline-flex shrink-0 items-center">
            <input
              type="checkbox"
              checked={custom}
              onChange={(event) => setCustom(event.target.checked)}
              className="peer sr-only"
            />
            <span
              aria-hidden="true"
              className="h-6 w-11 rounded-full bg-slate-200 transition-colors peer-checked:bg-brand-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-slate-900 after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow-sm after:transition-transform peer-checked:after:translate-x-5"
            />
          </span>
        </label>
        {custom ? (
          <div className="space-y-3">
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={translateUi("ui.searchByTechnologyCardNameOrContent")}
              className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-slate-900"
            />
            <p className="text-[11px] text-slate-500">
              <LocalizedText value={"ui.availableTechnologicalCards"} /> {visible.length}
            </p>
            <div className="max-h-52 space-y-2 overflow-y-auto">
              {visible.map((card) => {
                const cardMaterials = cardItems(card);
                return (
                  <button
                    type="button"
                    key={card.id}
                    onClick={() => choose(card)}
                    className={`flex w-full min-w-0 items-center justify-between gap-2 rounded-2xl border-2 p-3 text-left ${cardId === card.id ? "border-amber-400 bg-amber-50/30" : "border-slate-100 bg-white"}`}
                  >
                    <span className="min-w-0 truncate font-bold">{card.name}</span>
                    <span className="shrink-0 text-[11px]">
                      {cardMaterials.length} {translateUi("ui.materials2")} · {cost(cardMaterials).toFixed(2)}{" "}
                      {currencySign}
                    </span>
                  </button>
                );
              })}
              {!visible.length && (
                <p className="py-6 text-center text-slate-400">
                  {query
                    ? translateUi("ui.noTechnologyCardMatchingTheSearchWas")
                    : translateUi("ui.noTechCardFound")}
                </p>
              )}
            </div>
            <div className="space-y-1.5 border-t border-slate-100 pt-2">
              <strong className="text-slate-700">
                <LocalizedText value={"ui.materialConsumptionForTheCard"} />{" "}
                <span className="font-normal text-slate-400">{items.length}</span>
              </strong>
              <div className="max-h-48 space-y-1.5 overflow-y-auto">
                {items.map((item) => {
                  const product = products.find((entry) => entry.id === item.productId);
                  return (
                    <div
                      key={item.productId}
                      className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 p-2"
                    >
                      <span className="min-w-0 truncate">{product?.name ?? translateUi("ui.product2")}</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => quantity(item.productId, item.quantity - 1)}
                          className="size-7 rounded bg-slate-100"
                        >
                          −
                        </button>
                        <input
                          aria-label={`${product?.name ?? translateUi("ui.product2")} ${translateUi("ui.quantity")}`}
                          type="number"
                          min="0.01"
                          step="any"
                          value={item.quantity}
                          onChange={(event) => quantity(item.productId, Number(event.target.value))}
                          className="h-7 w-14 rounded border border-slate-200 text-center"
                        />
                        <button
                          type="button"
                          onClick={() => quantity(item.productId, item.quantity + 1)}
                          className="size-7 rounded bg-slate-100"
                        >
                          +
                        </button>
                        <span className="w-16 text-right font-bold">
                          {((product?.cost ?? 0) * item.quantity).toFixed(2)} {currencySign}
                        </span>
                      </div>
                    </div>
                  );
                })}
                {!items.length && (
                  <p className="py-4 text-center text-slate-400">
                    <LocalizedText value={"ui.noCardSelected"} />
                  </p>
                )}
              </div>
            </div>
            <div className="flex justify-between rounded-xl bg-slate-100 p-3 font-semibold">
              <span>
                <LocalizedText value={"ui.totalCostPriceForThisTechnician"} />
              </span>
              <strong>
                {cost(items).toFixed(2)} {currencySign}
              </strong>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-amber-200/60 bg-amber-50/50 p-4 text-center text-amber-900">
            <LocalizedText value={"ui.thisTechnicianUsesTheGeneralTechnologicalRoadmap"} />
          </div>
        )}
      </div>
      <div className="flex shrink-0 justify-end gap-2 border-t border-slate-100 pt-3 text-xs">
        <button type="button" onClick={onClose} className="min-h-9 rounded-xl bg-slate-100 px-4">
          <LocalizedText value={"ui.close"} />
        </button>
        <button
          type="button"
          disabled={custom && !cardId}
          onClick={() =>
            onSave({
              ...initial,
              useCustomMaterials: custom,
              techCardId: custom ? cardId : undefined,
              materials: custom ? items : undefined,
            })
          }
          className="min-h-9 rounded-xl bg-brand-primary px-4 font-bold disabled:cursor-not-allowed disabled:opacity-50"
        >
          <LocalizedText value={"ui.save"} />
        </button>
      </div>
    </BusinessFormDialog>
  );
}
