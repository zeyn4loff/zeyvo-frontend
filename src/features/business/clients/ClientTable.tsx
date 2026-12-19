import ResponsiveTable from "../components/ResponsiveTable";
import { useCurrencySymbol } from "../finance/businessCurrency";
import { Pencil, Trash2 } from "lucide-react";
import {
  balance,
  categoryLabels,
  formatClientDate,
  latestVisit,
  totalSpent,
  totalVisits,
  type Client,
} from "./clients";
import type { ClientProfileTab } from "./ClientProfileDialog";
import LocalizedText from "@/features/locale/LocalizedText";
import { useCustomerText } from "@/features/locale/customerText";

type Props = {
  clients: Client[];
  onOpen: (id: string, tab?: ClientProfileTab) => void;
  onDelete: (client: Client) => void;
};
const categoryTone: Record<Client["category"], string> = {
  vip: "border-amber-200 bg-amber-50 text-amber-800",
  regular: "border-emerald-200 bg-emerald-50 text-emerald-800",
  new: "border-blue-200 bg-blue-50 text-blue-800",
  risk: "border-rose-200 bg-rose-50 text-rose-800",
};

export default function ClientTable({ clients, onOpen, onDelete }: Props) {
  const currencySign = useCurrencySymbol();
  const translateUi = useCustomerText();
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
      <ResponsiveTable className="w-full min-w-[860px] border-collapse text-left text-xs font-semibold">
        <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
          <tr>
            {[
              "Müştəri",
              "Əlaqə məlumatları",
              "Kateqoriya",
              "Balanslar",
              "Qəbullar və məbləğ",
              "Sonuncu ziyarət",
              "Fəaliyyət",
            ].map((label) => (
              <th key={label} className="whitespace-nowrap px-4 py-3">
                <LocalizedText value={label} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {clients.map((client) => (
            <tr key={client.id} className="hover:bg-slate-50/70">
              <td className="px-4 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex size-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${client.gender === "male" ? "bg-blue-100 text-blue-800" : "bg-rose-100 text-rose-800"}`}
                  >
                    {client.name
                      .split(" ")
                      .map((part) => part[0])
                      .join("")
                      .slice(0, 2)
                      .toLocaleUpperCase("az-AZ")}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpen(client.id, "info")}
                    className="min-w-0 cursor-pointer text-left font-bold text-slate-900 hover:text-amber-700"
                  >
                    {client.name}
                  </button>
                </div>
              </td>
              <td className="px-4 py-3">
                <a
                  href={`tel:${client.phone}`}
                  className="block whitespace-nowrap tabular-nums text-slate-800 hover:text-amber-700"
                >
                  {client.phone}
                </a>
                <span className="block max-w-40 truncate text-[11px] font-normal text-slate-400">
                  {client.email || "—"}
                </span>
              </td>
              <td className="px-4 py-3">
                <span
                  className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] ${categoryTone[client.category]}`}
                >
                  {translateUi(categoryLabels[client.category])}
                </span>
              </td>
              <td className="px-4 py-3">
                <div className="flex flex-wrap gap-1">
                  <button
                    type="button"
                    onClick={() => onOpen(client.id, "stats")}
                    className="cursor-pointer whitespace-nowrap rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] text-emerald-800"
                  >
                    <LocalizedText value={"ui.dep"} /> {balance(client, "deposit").toFixed(2)} {currencySign}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpen(client.id, "loyalty")}
                    className="cursor-pointer whitespace-nowrap rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] text-amber-800"
                  >
                    <LocalizedText value={"ui.cashback"} /> {balance(client, "cashback").toFixed(2)}{" "}
                    {currencySign}
                  </button>
                </div>
              </td>
              <td className="px-4 py-3">
                <strong className="block whitespace-nowrap text-slate-900">
                  {totalSpent(client).toLocaleString("az-AZ")} {currencySign}
                </strong>
                <button
                  type="button"
                  onClick={() => onOpen(client.id, "history")}
                  className="cursor-pointer text-[11px] font-normal text-slate-500 hover:text-amber-700"
                >
                  {totalVisits(client)} <LocalizedText value={"ui.bookings"} />
                </button>
              </td>
              <td className="whitespace-nowrap px-4 py-3 font-normal text-slate-500">
                {formatClientDate(latestVisit(client))}
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onOpen(client.id, "info")}
                    aria-label={`${client.name} ${translateUi("ui.edit2")}`}
                    className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(client)}
                    aria-label={`${client.name} ${translateUi("ui.delete")}`}
                    className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </ResponsiveTable>
    </div>
  );
}
