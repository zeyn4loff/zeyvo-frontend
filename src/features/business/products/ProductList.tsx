import { useBusinessCurrency } from "../finance/businessCurrency";
import EmptyState from "../../../components/common/EmptyState";
import { Pencil, Trash2, Package } from "lucide-react";
import BusinessStatusBadge from "../components/BusinessStatusBadge";
import { money, type Product, type ProductData } from "./products";
import ProductTable from "./ProductTable";
import LocalizedText from "@/features/locale/LocalizedText";
import { useCustomerText } from "@/features/locale/customerText";

export const card = "rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5";
export function Empty({ children }: { children: string }) {
  return <EmptyState title={children} icon={Package} />;
}
export function RowActions({ edit, remove }: { edit: () => void; remove: () => void }) {
  const translateUi = useCustomerText();
  return (
    <div className="flex shrink-0 items-center gap-1">
      <button
        type="button"
        onClick={edit}
        aria-label={translateUi("ui.edit")}
        className="flex size-10 cursor-pointer items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
      >
        <Pencil size={17} />
      </button>
      <button
        type="button"
        onClick={remove}
        aria-label={translateUi("ui.delete2")}
        className="flex size-10 cursor-pointer items-center justify-center rounded-xl text-slate-500 hover:bg-red-50 hover:text-red-600"
      >
        <Trash2 size={17} />
      </button>
    </div>
  );
}
export function ProductList({
  products,
  data,
  onEdit,
  onDelete,
}: {
  products: Product[];
  data: ProductData;
  onEdit: (item: Product) => void;
  onDelete: (item: Product) => void;
}) {
  const currencyCode = useBusinessCurrency();
  const translateUi = useCustomerText();
  if (!products.length) return <Empty>{translateUi("ui.productNotFound")}</Empty>;
  return (
    <>
      <div className="space-y-2 lg:hidden">
        {products.map((item) => (
          <article key={item.id} className={`${card} flex flex-wrap items-start gap-2`}>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="break-words text-sm font-bold">{item.name}</h3>
                <BusinessStatusBadge
                  tone={
                    item.quantity === 0 ? "danger" : item.quantity <= item.minimum ? "warning" : "success"
                  }
                >
                  {translateUi(
                    item.quantity === 0
                      ? "ui.outOfStock"
                      : item.quantity <= item.minimum
                        ? "ui.lowStock"
                        : "ui.inStock",
                  )}
                </BusinessStatusBadge>
              </div>
              <p className="mt-1 break-words text-xs text-slate-500">
                {item.sku || translateUi("ui.noSku")} ·{" "}
                {data.categories.find((cat) => cat.id === item.categoryId)?.name ??
                  translateUi("ui.uncategorized")}{" "}
                ·{" "}
                {data.warehouses.find((wh) => wh.id === item.warehouseId)?.name ??
                  translateUi("ui.withoutStorage")}
              </p>
              <p className="mt-2 text-sm">
                <strong>
                  {item.quantity} {translateUi(item.unit)}
                </strong>
                <span className="ml-2 text-slate-500">
                  <LocalizedText value={"ui.min4"} /> {item.minimum} <LocalizedText value={"ui.cost3"} />{" "}
                  {money(item.cost, currencyCode)} <LocalizedText value={"ui.salePrice"} />{" "}
                  {money(item.price, currencyCode)}
                </span>
              </p>
            </div>
            <RowActions edit={() => onEdit(item)} remove={() => onDelete(item)} />
          </article>
        ))}
      </div>
      <div className="hidden lg:block">
        <ProductTable products={products} data={data} onEdit={onEdit} onDelete={onDelete} />
      </div>
    </>
  );
}
