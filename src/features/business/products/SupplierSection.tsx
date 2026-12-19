import EmptyState from "../../../components/common/EmptyState";
import {
  FileInput,
  Handshake,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Trash2,
  UserRound,
  Truck,
} from "lucide-react";
import { useState } from "react";
import type { ProductData, Supplier } from "./products";
import ProductMetricCard from "./ProductMetricCard";
import ProductSearchField from "./ProductSearchField";
import LocalizedText from "@/features/locale/LocalizedText";
import { useCustomerText } from "@/features/locale/customerText";

type Props = {
  suppliers: Supplier[];
  operations: ProductData["operations"];
  onCreate: () => void;
  onEdit: (supplier: Supplier) => void;
  onDelete: (supplier: Supplier) => void;
  onReceipt: (supplier: Supplier) => void;
};

function documentCount(supplier: Supplier, operations: ProductData["operations"]) {
  const name = supplier.name.trim().toLocaleLowerCase("az-AZ");
  return new Set(
    operations
      .filter(
        (item) =>
          item.type === "receipt" &&
          (item.supplierId
            ? item.supplierId === supplier.id
            : item.supplierName?.trim().toLocaleLowerCase("az-AZ") === name),
      )
      .map((item) => item.documentId ?? item.id),
  ).size;
}

function SupplierDetail({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof UserRound;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 items-center gap-2 text-xs leading-5">
      <Icon size={14} className="shrink-0 text-slate-400" aria-hidden="true" />
      <span className="shrink-0 text-slate-400">
        <LocalizedText value={label} />:
      </span>
      <span className="min-w-0 truncate font-medium text-slate-800">{children}</span>
    </div>
  );
}

function SupplierCard({
  supplier,
  operations,
  onEdit,
  onDelete,
  onReceipt,
}: {
  supplier: Supplier;
  operations: ProductData["operations"];
  onEdit: () => void;
  onDelete: () => void;
  onReceipt: () => void;
}) {
  const translateUi = useCustomerText();
  const initials =
    supplier.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toLocaleUpperCase("az-AZ") ?? "")
      .join("") || "T";
  return (
    <article className="flex min-w-0 flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300 hover:shadow-md">
      <div className="min-w-0 space-y-3">
        <div className="flex min-w-0 items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-amber-200 bg-amber-100 text-xs font-bold text-amber-900"
              aria-hidden="true"
            >
              {initials}
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold text-slate-900" title={supplier.name}>
                {supplier.name}
              </h3>
              {supplier.voen ? (
                <span className="mt-0.5 inline-block max-w-full truncate rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                  <LocalizedText value={"ui.tin"} /> {supplier.voen}
                </span>
              ) : (
                <span className="mt-0.5 block text-[10px] text-slate-400">
                  <LocalizedText value={"ui.counterparty"} />
                </span>
              )}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={onEdit}
              aria-label={`${supplier.name}: ${translateUi("ui.edit2")}`}
              className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-800"
            >
              <Pencil size={16} />
            </button>
            <button
              type="button"
              onClick={onDelete}
              aria-label={`${supplier.name}: ${translateUi("ui.delete")}`}
              className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>
        <div className="space-y-1.5 border-t border-slate-100 pt-2 text-slate-600">
          {supplier.contact && (
            <SupplierDetail icon={UserRound} label={translateUi("ui.person")}>
              {supplier.contact}
            </SupplierDetail>
          )}
          {supplier.phone && (
            <SupplierDetail icon={Phone} label={translateUi("ui.phone")}>
              <a href={`tel:${supplier.phone}`} className="hover:text-amber-700">
                {supplier.phone}
              </a>
            </SupplierDetail>
          )}
          {supplier.email && (
            <SupplierDetail icon={Mail} label={translateUi("ui.email")}>
              <a href={`mailto:${supplier.email}`} className="hover:text-amber-700">
                {supplier.email}
              </a>
            </SupplierDetail>
          )}
          {supplier.address && (
            <SupplierDetail icon={MapPin} label={translateUi("ui.address")}>
              {supplier.address}
            </SupplierDetail>
          )}
        </div>
        {supplier.note && (
          <p
            className="line-clamp-2 rounded-xl border border-slate-100 bg-slate-50 p-2 text-[11px] font-normal text-slate-500"
            title={supplier.note}
          >
            {supplier.note}
          </p>
        )}
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
        <span className="text-slate-500">
          <LocalizedText value={"ui.documents"} />{" "}
          <strong className="font-semibold text-slate-800">{documentCount(supplier, operations)}</strong>
        </span>
        <button
          type="button"
          onClick={onReceipt}
          className="inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-slate-100 px-2.5 text-[11px] font-semibold text-slate-700 transition hover:bg-brand-primary hover:text-slate-900"
        >
          <Plus size={13} />
          <LocalizedText value={"ui.deposit"} />
        </button>
      </div>
    </article>
  );
}

export default function SupplierSection({
  suppliers,
  operations,
  onCreate,
  onEdit,
  onDelete,
  onReceipt,
}: Props) {
  const translateUi = useCustomerText();
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().toLocaleLowerCase("az-AZ");
  const filtered = suppliers.filter((item) =>
    [item.name, item.contact, item.phone, item.email, item.voen, item.address].some((value) =>
      value?.toLocaleLowerCase("az-AZ").includes(normalizedQuery),
    ),
  );
  const receiptCount = new Set(
    operations.filter((item) => item.type === "receipt").map((item) => item.documentId ?? item.id),
  ).size;

  return (
    <section className="space-y-5" aria-label={translateUi("ui.listOfSuppliers")}>
      <div className="grid gap-3 sm:grid-cols-3">
        <ProductMetricCard
          label={translateUi("ui.totalSuppliers")}
          value={suppliers.length}
          detail={translateUi("ui.counterparty2")}
          icon={Truck}
          iconClassName="bg-blue-50 text-blue-600"
        />
        <ProductMetricCard
          label={translateUi("ui.activePartners")}
          value={suppliers.length}
          detail={translateUi("ui.company")}
          icon={Handshake}
          iconClassName="bg-emerald-50 text-emerald-600"
          valueClassName="text-emerald-700"
        />
        <ProductMetricCard
          label={translateUi("ui.stockReceipts")}
          value={receiptCount}
          detail={translateUi("ui.document")}
          icon={FileInput}
          iconClassName="bg-amber-50 text-amber-600"
        />
      </div>
      <ProductSearchField
        value={query}
        onChange={setQuery}
        ariaLabel={translateUi("ui.findASupplier")}
        placeholder={translateUi("ui.searchBySupplierNameTinContactPerson")}
        clearLabel={translateUi("ui.clearSearch")}
      />
      {filtered.length ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((supplier) => (
            <SupplierCard
              key={supplier.id}
              supplier={supplier}
              operations={operations}
              onEdit={() => onEdit(supplier)}
              onDelete={() => onDelete(supplier)}
              onReceipt={() => onReceipt(supplier)}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          title={
            normalizedQuery
              ? translateUi("ui.noMatchingSupplierFound")
              : translateUi("ui.theSupplierListIsEmpty")
          }
          description={
            normalizedQuery ? translateUi("ui.changeTheSearchAndTryAgain") : translateUi("ui.addANewSupplier")
          }
          icon={Truck}
          actionLabel={normalizedQuery ? translateUi("ui.resetSearch") : translateUi("ui.addSupplier")}
          onAction={normalizedQuery ? () => setQuery("") : onCreate}
        />
      )}
    </section>
  );
}
