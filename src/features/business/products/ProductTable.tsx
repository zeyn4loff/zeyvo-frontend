import ResponsiveTable from "../components/ResponsiveTable";
import { useBusinessCurrency } from "../finance/businessCurrency";
import { Pencil, Trash2 } from "lucide-react";
import BusinessStatusBadge from "../components/BusinessStatusBadge";
import { money, type Product, type ProductData } from "./products";
import { useCustomerText } from "@/features/locale/customerText";
import LocalizedText from "@/features/locale/LocalizedText";

export default function ProductTable({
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
  const translateUi = useCustomerText();
  const currencyCode = useBusinessCurrency();
  return (
    <div className="overflow-x-auto rounded-3xl border border-slate-200 bg-white shadow-sm">
      <ResponsiveTable className="w-full min-w-[780px] text-left text-xs">
        <thead className="bg-slate-50 text-slate-600">
          <tr>
            {[
              "ui.productAndSku",
              "ui.warehouse",
              "stock.minimum",
              "stock.available",
              "ui.status3",
              "stock.cost",
              "ui.totalAmount",
              "",
            ].map((label, index) => (
              <th key={index} scope="col" className="px-3 py-4 font-bold first:pl-5">
                <LocalizedText value={label} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {products.map((item) => {
            const low = item.quantity <= item.minimum;
            return (
              <tr key={item.id} className="hover:bg-slate-50/60">
                <td className="px-3 py-4 pl-5">
                  <strong className="block max-w-52 leading-tight">{item.name}</strong>
                  <span className="mt-1 block text-[11px] text-slate-400">
                    {item.sku || translateUi("ui.noSku")}
                  </span>
                </td>
                <td className="px-3 py-4">
                  {data.warehouses.find((warehouse) => warehouse.id === item.warehouseId)?.name ??
                    translateUi("ui.withoutStorage")}
                </td>
                <td className="px-3 py-4">
                  {item.minimum} {translateUi(item.unit)}
                </td>
                <td className="px-3 py-4 font-bold">
                  {item.quantity} {translateUi(item.unit)}
                </td>
                <td className="px-3 py-4">
                  <BusinessStatusBadge tone={item.quantity === 0 ? "danger" : low ? "warning" : "success"}>
                    {translateUi(item.quantity === 0 ? "ui.outOfStock" : low ? "ui.lowStock" : "ui.inStock")}
                  </BusinessStatusBadge>
                </td>
                <td className="px-3 py-4">{money(item.cost, currencyCode)}</td>
                <td className="px-3 py-4 font-bold">{money(item.quantity * item.cost, currencyCode)}</td>
                <td className="px-3 py-4">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onEdit(item)}
                      aria-label={`${item.name}: ${translateUi("ui.edit2")}`}
                      className="flex size-9 cursor-pointer items-center justify-center rounded-lg hover:bg-slate-100"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item)}
                      aria-label={`${item.name}: ${translateUi("ui.delete")}`}
                      className="flex size-9 cursor-pointer items-center justify-center rounded-lg hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </ResponsiveTable>
    </div>
  );
}
