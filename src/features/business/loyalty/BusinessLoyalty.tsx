import BusinessPageLoading from "../components/BusinessPageLoading";
import { showToast as setMessage } from "../../../components/common/toast";
import { Plus } from "lucide-react";
import { useState } from "react";
import type { BusinessSession } from "../auth/businessSession";
import BusinessDeleteDialog from "../components/BusinessDeleteDialog";
import BusinessHeaderButton from "../components/BusinessHeaderButton";
import BusinessHeaderPortal from "../components/BusinessHeaderPortal";
import BusinessPagination from "../components/BusinessPagination";
import { BusinessTabButton, BusinessTabNav } from "../components/BusinessTabs";
import { useActiveBusinessContext } from "../directory/activeContext";
import { useServices } from "../services/useServices";
import LoyaltyDialog from "./LoyaltyDialog";
import LoyaltyProgramDialog from "./LoyaltyProgramDialog";
import LoyaltyFilters, { type FilterKey, type FilterValues } from "./LoyaltyFilters";
import LoyaltySummary from "./LoyaltySummary";
import LoyaltyTable from "./LoyaltyTable";
import type { GiftCard, LoyaltyRule, LoyaltyTab, Subscription } from "./loyalty";
import { useLoyalty } from "./useLoyalty";
import LocalizedText from "@/features/locale/LocalizedText";
import { useCustomerText } from "@/features/locale/customerText";

type Entry = LoyaltyRule | GiftCard | Subscription;
const emptyLoyaltyFilters = () => ({ status: "all", type: "all", sale: "all", online: "all", target: "all" });
const tabs: { id: LoyaltyTab; label: string; action: string }[] = [
  { id: "cards_cashback", label: "Loyallıq kartları və cashback", action: "Yeni kart / qayda" },
  { id: "gift_cards", label: "Hədiyyə kartları", action: "Yeni hədiyyə kartı" },
  { id: "subscriptions", label: "Abunəliklər", action: "Yeni abunəlik" },
];

export default function BusinessLoyalty({ session }: { session: BusinessSession }) {
  const translateUi = useCustomerText();
  const { data, saveEntry, removeEntry, saveProgram, loading, error } = useLoyalty(session);
  const activeBusiness = useActiveBusinessContext(session);
  const { data: serviceData, loading: servicesLoading } = useServices(session);
  const services = serviceData.services.filter(
    (service) => (service.businessId ?? activeBusiness?.businessId) === activeBusiness?.businessId,
  );
  const serviceCategories = serviceData.categories.filter((category) =>
    services.some((service) => service.categoryId === category.id),
  );
  const [tab, setTab] = useState<LoyaltyTab>("cards_cashback");
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState(emptyLoyaltyFilters);
  const [filterOpen, setFilterOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [editing, setEditing] = useState<Entry | null | undefined>(undefined);
  const [deleting, setDeleting] = useState<Entry | null>(null);
  const [programOpen, setProgramOpen] = useState(false);
  const items: Entry[] =
    tab === "cards_cashback" ? data.rules : tab === "gift_cards" ? data.giftCards : data.subscriptions;
  const counts = {
    cards_cashback: data.rules.length,
    gift_cards: data.giftCards.filter((x) => x.status === "active").length,
    subscriptions: data.subscriptions.filter((x) => x.status === "active").length,
  };
  const filtered = items.filter((item) => {
    if (filters.status !== "all" && item.status !== filters.status) return false;
    if (filters.type !== "all" && (!("type" in item) || item.type !== filters.type)) return false;
    if (
      filters.target !== "all" &&
      (!("target" in item) || item.target !== (filters.target === "all_clients" ? "all" : filters.target))
    )
      return false;
    if (
      filters.sale !== "all" &&
      (!("availableForSale" in item) || item.availableForSale !== (filters.sale === "available"))
    )
      return false;
    if (
      filters.online !== "all" &&
      (!("availableOnline" in item) || item.availableOnline !== (filters.online === "online"))
    )
      return false;
    const searchText =
      "nominal" in item
        ? `${item.name} ${item.serviceName} ${item.nominal} ${item.salePrice}`
        : "visitsCount" in item
          ? `${item.name} ${item.serviceNames}`
          : item.name;
    return searchText.toLocaleLowerCase("az-AZ").includes(query.trim().toLocaleLowerCase("az-AZ"));
  });
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const shown = filtered.slice(
    (Math.min(page, totalPages) - 1) * pageSize,
    Math.min(page, totalPages) * pageSize,
  );
  function selectTab(next: LoyaltyTab) {
    setTab(next);
    setQuery("");
    setFilters(emptyLoyaltyFilters());
    setPage(1);
    setMessage("");
  }
  function changeFilter(key: FilterKey, value: string) {
    setFilters((current) => ({ ...current, [key]: value }));
    setPage(1);
  }
  function resetFilters() {
    setFilters(emptyLoyaltyFilters());
    setQuery("");
    setPage(1);
  }
  function applyFilters(values: FilterValues) {
    setFilters(values);
    setPage(1);
  }
  async function save(item: Entry) {
    const ok = await saveEntry(
      tab === "cards_cashback" ? "rule" : tab === "gift_cards" ? "gift_card" : "subscription",
      item,
      items.some((x) => x.id === item.id),
    );
    setMessage(translateUi(ok ? "ui.saved" : "ui.failedToSave"));
    return ok;
  }
  async function remove() {
    if (!deleting) return;
    if (
      await removeEntry(
        tab === "cards_cashback" ? "rule" : tab === "gift_cards" ? "gift_card" : "subscription",
        deleting.id,
      )
    ) {
      setMessage(translateUi("ui.deleted"));
      setDeleting(null);
    } else setMessage(translateUi("ui.couldNotDelete"));
  }
  if (loading || servicesLoading) return <BusinessPageLoading />;

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 px-4 py-5 sm:px-7 sm:py-7">
      <BusinessHeaderPortal slot="title">
        <LocalizedText value={"ui.loyaltyProgram"} />
      </BusinessHeaderPortal>
      <BusinessHeaderPortal slot="subtitle">
        <LocalizedText value={"ui.loyaltyCardsGiftCardsAndSubscriptions"} />
      </BusinessHeaderPortal>
      <BusinessHeaderPortal slot="actions">
        <BusinessHeaderButton data-guide="loyalty.create" onClick={() => setEditing(null)}>
          <Plus />
          {translateUi(tabs.find((x) => x.id === tab)?.action ?? "")}
        </BusinessHeaderButton>
      </BusinessHeaderPortal>
      <BusinessTabNav label={translateUi("ui.loyaltySections")}>
        {tabs.map((item) => (
          <BusinessTabButton
            key={item.id}
            active={tab === item.id}
            count={counts[item.id]}
            onClick={() => selectTab(item.id)}
          >
            <LocalizedText value={item.label} />
          </BusinessTabButton>
        ))}
      </BusinessTabNav>
      {error && (
        <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
          <LocalizedText value={error} />
        </p>
      )}
      {loading && (
        <p className="text-sm text-slate-500">
          <LocalizedText value={"ui.loading"} />
        </p>
      )}
      {tab === "cards_cashback" && (
        <div className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-600">
            <strong className="text-slate-900">
              <LocalizedText value={"ui.generalBonusRules"} />
            </strong>
            <span className="block">
              <LocalizedText value={"ui.theValueOfPointsAndTheBasic"} />
            </span>
          </p>
          <button
            type="button"
            onClick={() => setProgramOpen(true)}
            className="min-h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold sm:shrink-0"
          >
            <LocalizedText value={"ui.changeTheGeneralRules"} />
          </button>
        </div>
      )}
      <LoyaltySummary tab={tab} data={data} />
      <LoyaltyFilters
        tab={tab}
        query={query}
        onQuery={(value) => {
          setQuery(value);
          setPage(1);
        }}
        filters={filters}
        onFilter={changeFilter}
        onApply={applyFilters}
        open={filterOpen}
        onOpen={setFilterOpen}
        onReset={resetFilters}
      />

      <LoyaltyTable
        tab={tab}
        entries={shown}
        onEdit={setEditing}
        onDelete={setDeleting}
        onCreate={() => setEditing(null)}
      />
      <BusinessPagination
        totalItems={filtered.length}
        currentPage={page}
        pageSize={pageSize}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
        itemFromLabel={
          tab === "cards_cashback"
            ? translateUi("ui.cardsRules")
            : tab === "gift_cards"
              ? translateUi("ui.fromAGiftCard")
              : translateUi("ui.fromSubscription")
        }
        onPageChange={setPage}
      />
      {programOpen && (
        <LoyaltyProgramDialog
          value={data.program}
          onClose={() => setProgramOpen(false)}
          onSave={saveProgram}
        />
      )}
      {editing !== undefined && (
        <LoyaltyDialog
          key={`${tab}-${editing?.id ?? "new"}`}
          tab={tab}
          entry={editing}
          services={services}
          categories={serviceCategories}
          onClose={() => setEditing(undefined)}
          onSave={save}
        />
      )}
      {deleting && (
        <BusinessDeleteDialog name={deleting.name} onClose={() => setDeleting(null)} onDelete={remove} />
      )}
    </main>
  );
}
