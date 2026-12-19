import { businessControlClass } from "../components/BusinessField";
import { businessLabelClass } from "../components/BusinessField";
import type { Dispatch, SetStateAction } from "react";
import BusinessFormDialog from "../components/BusinessFormDialog";
import type { ProductData } from "./products";
import LocalizedText from "@/features/locale/LocalizedText";
import { useCustomerText } from "@/features/locale/customerText";

type Props = {
  data: ProductData;
  warehouse: string;
  category: string;
  stockFilter: string;
  setWarehouse: Dispatch<SetStateAction<string>>;
  setCategory: Dispatch<SetStateAction<string>>;
  setStockFilter: Dispatch<SetStateAction<string>>;
  onClose: () => void;
};
export default function ProductFilterDialog({
  data,
  warehouse,
  category,
  stockFilter,
  setWarehouse,
  setCategory,
  setStockFilter,
  onClose,
}: Props) {
  const translateUi = useCustomerText();
  return (
    <BusinessFormDialog title={translateUi("ui.productFilters")} size="medium" onClose={onClose}>
      <div className="space-y-3">
        <label className={businessLabelClass}>
          <LocalizedText value={"ui.warehouse"} />
          <select
            value={warehouse}
            onChange={(event) => setWarehouse(event.target.value)}
            className={businessControlClass}
          >
            <option value="auto">{translateUi("ui.currentBranch")}</option>
            <option value="all">{translateUi("ui.allWarehouses")}</option>
            {data.warehouses.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label className={businessLabelClass}>
          <LocalizedText value={"ui.category2"} />
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className={businessControlClass}
          >
            <option value="all">{translateUi("ui.allCategories")}</option>
            {data.categories.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label className={businessLabelClass}>
          <LocalizedText value={"ui.balance4"} />
          <select
            value={stockFilter}
            onChange={(event) => setStockFilter(event.target.value)}
            className={businessControlClass}
          >
            <option value="all">{translateUi("ui.allRemainders")}</option>
            <option value="low">{translateUi("ui.lowStock")}</option>
            <option value="out">{translateUi("ui.outOfStock2")}</option>
            <option value="available">{translateUi("ui.sufficientStock")}</option>
          </select>
        </label>
        <div className="flex gap-2 pt-2">
          <button
            type="button"
            onClick={() => {
              setWarehouse("auto");
              setCategory("all");
              setStockFilter("all");
            }}
            className="min-h-11 flex-1 cursor-pointer rounded-xl bg-slate-100 px-4 font-semibold"
          >
            <LocalizedText value={"ui.reset"} />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 flex-1 cursor-pointer rounded-xl bg-brand-primary px-4 font-semibold"
          >
            <LocalizedText value={"ui.show"} />
          </button>
        </div>
      </div>
    </BusinessFormDialog>
  );
}
