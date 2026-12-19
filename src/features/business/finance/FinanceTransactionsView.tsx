import ResponsiveTable from "../components/ResponsiveTable";
import { useFormatMoney } from "./businessCurrency";
import { TransactionFilterDialog } from "./TransactionFilterDialog";
import EmptyState from "../../../components/common/EmptyState";
import BusinessPagination from "../components/BusinessPagination";
import { useState, type Dispatch, type SetStateAction } from "react";
import { Download, Pencil, Plus, Search, Trash2, ReceiptText, SlidersHorizontal } from "lucide-react";
import { type FinanceData, type FinanceKind, type FinanceTransaction } from "./finance";
import FinanceReportDialog from "./FinanceReportDialog";
import { txLabels, type DeleteSetter } from "./FinanceViewShared";
import LocalizedText from "@/features/locale/LocalizedText";
import { useCustomerText } from "@/features/locale/customerText";

type TransactionsProps = {
  data: FinanceData;
  reportEmail: string;
  reportBusinessId?: string;
  transactions: FinanceTransaction[];
  shown: FinanceTransaction[];
  totalPages: number;
  page: number;
  pageSize: number;
  setPageSize: Dispatch<SetStateAction<number>>;
  search: string;
  typeFilter: string;
  accountFilter: string;
  categoryFilter: string;
  monthFilter: string;
  setPage: Dispatch<SetStateAction<number>>;
  setSearch: Dispatch<SetStateAction<string>>;
  setTypeFilter: Dispatch<SetStateAction<string>>;
  setAccountFilter: Dispatch<SetStateAction<string>>;
  setCategoryFilter: Dispatch<SetStateAction<string>>;
  setMonthFilter: Dispatch<SetStateAction<string>>;
  setTransactionType: Dispatch<SetStateAction<FinanceKind>>;
  setTransactionDialog: Dispatch<SetStateAction<FinanceTransaction | null | undefined>>;
  setDeleting: DeleteSetter;
};
export function FinanceTransactionsView({
  data,
  reportEmail,
  reportBusinessId,
  transactions,
  shown,
  page,
  pageSize,
  setPageSize,
  search,
  typeFilter,
  accountFilter,
  categoryFilter,
  monthFilter,
  setPage,
  setSearch,
  setTypeFilter,
  setAccountFilter,
  setCategoryFilter,
  setMonthFilter,
  setTransactionType,
  setTransactionDialog,
  setDeleting,
}: TransactionsProps) {
  const translateUi = useCustomerText();
  const formatMoney = useFormatMoney();
  const [reportOpen, setReportOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  return (
    <>
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => {
            setTransactionType("income");
            setTransactionDialog(null);
          }}
          className="flex min-h-9 items-center justify-center gap-1.5 rounded-xl bg-brand-primary px-4 text-xs font-bold"
        >
          <Plus size={15} />
          <LocalizedText value={"ui.newTransaction"} />
        </button>
      </div>
      <div className="space-y-3">
        <div className="flex gap-2">
          <label className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3">
            <Search size={16} className="shrink-0 text-slate-400" />
            <input
              aria-label={translateUi("ui.searchTransaction")}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={translateUi("ui.searchForATransactionDescriptionOrCounterparty")}
              className="min-w-0 flex-1 text-xs outline-none"
            />
          </label>
          <button
            type="button"
            onClick={() => setFiltersOpen((open) => !open)}
            aria-label={translateUi("ui.filters")}
            aria-expanded={filtersOpen}
            className="flex min-h-11 items-center gap-1 rounded-2xl border border-slate-200 bg-white px-3 text-xs font-semibold"
          >
            <SlidersHorizontal size={16} />
            <span className="hidden sm:inline">
              <LocalizedText value={"ui.filters"} />
            </span>
          </button>
          <button
            type="button"
            onClick={() => setReportOpen(true)}
            aria-label={translateUi("ui.export2")}
            className="flex min-h-11 items-center gap-1 rounded-2xl border border-slate-200 bg-white px-3 text-xs font-semibold"
          >
            <Download size={16} />
            <span className="hidden sm:inline">
              <LocalizedText value={"ui.export2"} />
            </span>
          </button>
        </div>
        {(typeFilter !== "all" ||
          accountFilter !== "all" ||
          categoryFilter !== "all" ||
          monthFilter ||
          search) && (
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="text-slate-400">
              <LocalizedText value={"ui.active3"} />
            </span>
            {typeFilter !== "all" && (
              <button
                type="button"
                onClick={() => setTypeFilter("all")}
                className="rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-1 font-semibold"
              >
                <LocalizedText value={"ui.type4"} /> {translateUi(txLabels[typeFilter as FinanceKind])} ✕
              </button>
            )}
            {accountFilter !== "all" && (
              <button
                type="button"
                onClick={() => setAccountFilter("all")}
                className="rounded-xl border border-blue-200 bg-blue-50 px-2.5 py-1 font-semibold"
              >
                <LocalizedText value={"ui.account2"} />{" "}
                {data.accounts.find((x) => x.id === accountFilter)?.name} ✕
              </button>
            )}
            {categoryFilter !== "all" && (
              <button
                type="button"
                onClick={() => setCategoryFilter("all")}
                className="rounded-xl border border-purple-200 bg-purple-50 px-2.5 py-1 font-semibold"
              >
                <LocalizedText value={"ui.category3"} />{" "}
                {data.categories.find((x) => x.id === categoryFilter)?.name} ✕
              </button>
            )}
            {monthFilter && (
              <button
                type="button"
                onClick={() => setMonthFilter("")}
                className="rounded-xl border border-slate-200 bg-slate-100 px-2.5 py-1 font-semibold"
              >
                <LocalizedText value={"ui.month3"} /> {monthFilter} ✕
              </button>
            )}
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="rounded-xl border border-slate-200 bg-slate-100 px-2.5 py-1 font-semibold"
              >
                <LocalizedText value={"ui.search2"} /> {search} ✕
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setTypeFilter("all");
                setAccountFilter("all");
                setCategoryFilter("all");
                setMonthFilter("");
                setSearch("");
                setPage(1);
              }}
              className="font-semibold text-rose-600 underline"
            >
              <LocalizedText value={"ui.resetAll"} />
            </button>
          </div>
        )}
      </div>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="max-w-full overflow-x-auto">
          <ResponsiveTable className="w-full min-w-[800px] border-collapse text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-500">
              <tr>
                {[
                  "Tarix və vaxt",
                  "Əməliyyat / Təyinat",
                  "Kateqoriya",
                  "Hesab",
                  "Məbləğ",
                  "Əməliyyatlar",
                ].map((label) => (
                  <th key={label} scope="col" className="whitespace-nowrap px-4 py-3">
                    <LocalizedText value={label} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {shown.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-50">
                  <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                    <strong className="block text-slate-700">{tx.date}</strong>
                    <span className="font-mono text-[11px] text-slate-400">{tx.time ?? ""}</span>
                  </td>
                  <td className="min-w-48 px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span
                        className={`size-1.5 shrink-0 rounded-full ${tx.type === "income" ? "bg-emerald-500" : tx.type === "expense" ? "bg-rose-500" : "bg-indigo-500"}`}
                      />
                      <strong className="text-slate-900">
                        <LocalizedText value={tx.title} />
                      </strong>
                    </div>
                    {tx.counterparty && (
                      <p className="mt-0.5 text-[11px] text-slate-400">{tx.counterparty}</p>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold">
                      {data.categories.find((x) => x.id === tx.categoryId)?.name ??
                        translateUi(tx.type === "transfer" ? "ui.internalTransfer" : "ui.other")}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                    {data.accounts.find((x) => x.id === tx.accountId)?.name ?? translateUi("ui.account")}
                    {tx.type === "transfer" &&
                      ` → ${data.accounts.find((x) => x.id === tx.toAccountId)?.name ?? translateUi("ui.account")}`}
                  </td>
                  <td
                    className={`whitespace-nowrap px-4 py-3 font-mono font-bold ${tx.type === "income" ? "text-emerald-600" : tx.type === "expense" ? "text-rose-600" : "text-indigo-600"}`}
                  >
                    {tx.type === "income" ? "+ " : tx.type === "expense" ? "− " : ""}
                    {formatMoney(tx.amount)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <div className="flex justify-end gap-1">
                      {!tx.sourceType && !tx.payrollId && (
                        <>
                          <button
                            type="button"
                            onClick={() => setTransactionDialog(tx)}
                            aria-label={`${tx.title} ${translateUi("ui.edit2")}`}
                            className="flex size-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleting({ kind: "transaction", id: tx.id, name: tx.title })}
                            aria-label={`${tx.title} ${translateUi("ui.delete")}`}
                            className="flex size-9 items-center justify-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                          >
                            <Trash2 size={16} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {!shown.length && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center">
                    <EmptyState
                      title={translateUi("ui.noTransactionsFound")}
                      description={translateUi("ui.changeTheSearchOrFilters2")}
                      icon={ReceiptText}
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </ResponsiveTable>
        </div>
        {transactions.length > 0 && (
          <BusinessPagination
            totalItems={transactions.length}
            currentPage={page}
            pageSize={pageSize}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
            itemFromLabel={translateUi("ui.fromTheTransaction")}
            onPageChange={setPage}
          />
        )}
      </div>
      {filtersOpen && (
        <TransactionFilterDialog
          data={data}
          current={{ type: typeFilter, account: accountFilter, category: categoryFilter }}
          onClose={() => setFiltersOpen(false)}
          onApply={(filters) => {
            setTypeFilter(filters.type);
            setAccountFilter(filters.account);
            setCategoryFilter(filters.category);
            setPage(1);
          }}
        />
      )}
      {reportOpen && (
        <FinanceReportDialog
          data={data}
          filteredTransactions={transactions}
          defaultEmail={reportEmail}
          businessId={reportBusinessId}
          onClose={() => setReportOpen(false)}
        />
      )}
    </>
  );
}
