import { useCurrencySymbol } from "../finance/businessCurrency";
import { Trash2 } from "lucide-react";
import {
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
const card = "rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5";
interface Props {
  clients: Client[];
  onOpen: (id: string, tab?: ClientProfileTab) => void;
  onDelete: (client: Client) => void;
}
export default function ClientMobileList({ clients, onOpen, onDelete }: Props) {
  const currencySign = useCurrencySymbol();
  const translateUi = useCustomerText();
  return (
    <div className="space-y-2 lg:hidden">
      {clients.map((item) => (
        <article key={item.id} className={card}>
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-xs font-bold text-white">
              {item.name
                .split(" ")
                .map((part) => part[0])
                .join("")
                .slice(0, 2)
                .toLocaleUpperCase("az-AZ")}
            </span>
            <div className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => onOpen(item.id)}
                className="cursor-pointer break-words text-left text-sm font-bold hover:underline"
              >
                {item.name}
              </button>
              <p className="mt-1 break-words text-xs text-slate-500">{item.phone}</p>
              <div className="mt-2 flex flex-wrap gap-1">
                <span className="rounded-md bg-amber-50 px-2 py-1 text-[11px] font-bold text-amber-900">
                  {translateUi(categoryLabels[item.category])}
                </span>
                <button
                  type="button"
                  onClick={() => onOpen(item.id, "history")}
                  className="cursor-pointer rounded-md bg-slate-100 px-2 py-1 text-[11px]"
                >
                  {totalVisits(item)} <LocalizedText value={"ui.visit"} />
                </button>
                <button
                  type="button"
                  onClick={() => onOpen(item.id, "stats")}
                  className="cursor-pointer rounded-md bg-slate-100 px-2 py-1 text-[11px]"
                >
                  {totalSpent(item)} {currencySign}
                </button>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                <LocalizedText value={"ui.lastVisit2"} /> {formatClientDate(latestVisit(item))}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onDelete(item)}
              aria-label={`${item.name} ${translateUi("ui.delete")}`}
              className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl text-slate-500 hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 size={17} />
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}
