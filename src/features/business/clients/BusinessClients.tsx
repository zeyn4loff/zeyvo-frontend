import { fetchClientDetail } from "./clientsApi";
import { useEffect } from "react";
import { returnGroups } from "./returnGroups";
import { bakuDate } from "../reports/period";
import BusinessPageLoading from "../components/BusinessPageLoading";
import { showToast as setMessage } from "../../../components/common/toast";
import EmptyState from "../../../components/common/EmptyState";
import BusinessPagination from "../components/BusinessPagination";
import { useState } from "react";
import BusinessFilterButton from "../components/BusinessFilterButton";
import { Download, FileText, Plus, Search, Star, Upload, UsersRound, Wallet, X } from "lucide-react";
import type { BusinessSession } from "../auth/businessSession";
import { useBookings } from "../calendar/useBookings";
import { useActiveBusinessContext } from "../directory/activeContext";
import BusinessDeleteDialog from "../components/BusinessDeleteDialog";
import BusinessHeaderPortal from "../components/BusinessHeaderPortal";
import BusinessHeaderButton from "../components/BusinessHeaderButton";
import { BusinessTabButton, BusinessTabNav } from "../components/BusinessTabs";
import { useStaff } from "../staff/useStaff";
import ClientProfileDialog from "./ClientProfileDialog";
import { useLoyalty } from "../loyalty/useLoyalty";
import { useServices } from "../services/useServices";
import type { ClientProfileTab } from "./ClientProfileDialog";
import ClientTable from "./ClientTable";
import ClientMobileList from "./ClientMobileList";
import ClientFilterDialog from "./ClientFilterDialog";
import ClientSummaryCards from "./ClientSummaryCards";
import { ClientExportDialog, ClientImportDialog } from "./ClientTransferDialogs";
import {
  categoryLabels,
  genderLabels,
  latestVisit,
  phoneDigits,
  totalSpent,
  totalVisits,
  upcomingBirthday,
  type Client,
  type ClientCategory,
  type ClientGender,
} from "./clients";
import { clientsToCsv, parseClientsCsv, parseClientsPaste } from "./csv";
import { useClients } from "./useClients";
import { useFormatMoney } from "../finance/businessCurrency";
import LocalizedText from "@/features/locale/LocalizedText";
import { useCustomerText } from "@/features/locale/customerText";
type Tab = "due" | "inactive" | "all" | ClientCategory | "birthdays";
export default function BusinessClients({ session }: { session: BusinessSession }) {
  const translateUi = useCustomerText();
  const formatMoney = useFormatMoney();
  const {
    clients,
    save,
    remove: deleteClient,
    refresh,
    error: clientError,
    loading: clientsLoading,
  } = useClients(session);
  const {
    data: loyaltyData,
    issues: loyaltyIssues,
    issue: issueLoyalty,
    redeem: redeemLoyalty,
    error: loyaltyError,
  } = useLoyalty(session);
  const { data: serviceData } = useServices(session);
  const { bookings, loading: waiting, error: bookingError } = useBookings(session);
  const groups =
    waiting || bookingError
      ? new Map<string, string>()
      : returnGroups(clients, bookings, bakuDate.format(new Date()));
  const activeBusiness = useActiveBusinessContext(session);
  const { data: staffData } = useStaff(session);
  const staff = staffData.members;
  const [tab, setTab] = useState<Tab>("all");
  const [search, setSearch] = useState("");
  const [gender, setGender] = useState<ClientGender | "all">("all");
  const [category, setCategory] = useState<ClientCategory | "all">("all");
  const [sort, setSort] = useState("recent");
  const [filterOpen, setFilterOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [editingId, setEditingId] = useState<string | null | undefined>(undefined);
  const [openingTab, setOpeningTab] = useState<ClientProfileTab>("info");
  const [deleting, setDeleting] = useState<Client | null>(null);
  const [transferDialog, setTransferDialog] = useState<"import" | "export" | null>(null);
  const [detail, setDetail] = useState<{ business: string; client: Client }>();
  const businessId = activeBusiness?.businessId;
  const selected =
    detail && detail.business === businessId && detail.client.id === editingId ? detail.client : null;
  useEffect(() => {
    if (!businessId || !editingId) return;
    let alive = true;
    fetchClientDetail(businessId, editingId)
      .then((client) => {
        if (alive) setDetail({ business: businessId, client });
      })
      .catch(() => {
        if (alive) {
          setEditingId(undefined);
          setMessage(translateUi("crm.detailError"));
        }
      });
    return () => {
      alive = false;
    };
  }, [businessId, editingId, clients, translateUi]);
  const totalSpentAll = clients.reduce((sum, item) => sum + totalSpent(item), 0);
  const totalVisitCount = clients.reduce((sum, item) => sum + totalVisits(item), 0);
  const tabs: { id: Tab; name: string; count: number }[] = [
    { id: "all", name: "Bütün müştərilər", count: clients.length },
    { id: "regular", name: "Daimi", count: clients.filter((item) => item.category === "regular").length },
    { id: "vip", name: "VIP müştərilər", count: clients.filter((item) => item.category === "vip").length },
    { id: "new", name: "Yeni", count: clients.filter((item) => item.category === "new").length },
    { id: "birthdays", name: "Ad günləri", count: clients.filter((item) => upcomingBirthday(item)).length },
    { id: "risk", name: "Risk qrupu", count: clients.filter((item) => item.category === "risk").length },
    { id: "due", name: "crm.due", count: clients.filter((c) => groups.get(c.id) === "due").length },
    {
      id: "inactive",
      name: "crm.inactive",
      count: clients.filter((c) => groups.get(c.id) === "inactive").length,
    },
  ];
  const query = search.toLocaleLowerCase("az-AZ").trim();
  const digits = phoneDigits(search);
  const filtered = clients
    .filter(
      (item) =>
        (tab === "all" ||
          (tab === "due" || tab === "inactive"
            ? groups.get(item.id) === tab
            : tab === "birthdays"
              ? upcomingBirthday(item)
              : item.category === tab)) &&
        (category === "all" || item.category === category) &&
        (gender === "all" || item.gender === gender) &&
        (!query ||
          `${item.name} ${item.email} ${item.cardNumber ?? ""}`.toLocaleLowerCase("az-AZ").includes(query) ||
          (digits.length >= 2 && phoneDigits(item.phone).includes(digits))),
    )
    .sort((a, b) =>
      sort === "spent_desc"
        ? totalSpent(b) - totalSpent(a)
        : sort === "visits_desc"
          ? totalVisits(b) - totalVisits(a)
          : sort === "name_asc"
            ? a.name.localeCompare(b.name, "az")
            : sort === "name_desc"
              ? b.name.localeCompare(a.name, "az")
              : latestVisit(b).localeCompare(latestVisit(a)),
    );
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const shown = filtered.slice((Math.min(page, pages) - 1) * pageSize, Math.min(page, pages) * pageSize);
  async function saveClient(item: Client) {
    if (clients.some((old) => old.id !== item.id && phoneDigits(old.phone) === phoneDigits(item.phone))) {
      setMessage(translateUi("ui.thisPhoneNumberIsAlreadyOwnedBy"));
      return false;
    }
    const existing = clients.some((old) => old.id === item.id);
    const saved = await save(item);
    if (saved) setMessage(translateUi(existing ? "ui.clientDetailsSaved" : "ui.clientAdded"));
    else setMessage(translateUi("ui.couldNotSaveClient"));
    return saved;
  }
  function openProfile(id: string, initialTab: ClientProfileTab = "info") {
    setDetail(undefined);
    setOpeningTab(initialTab);
    setEditingId(id);
  }
  async function remove() {
    if (!deleting) return;
    if (await deleteClient(deleting.id)) {
      setMessage(translateUi("ui.clientDeleted"));
      setDeleting(null);
      if (editingId === deleting.id) setEditingId(undefined);
    } else setMessage(translateUi("ui.couldNotDeleteClient"));
  }
  function downloadCsv() {
    const blob = new Blob([clientsToCsv(clients)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "zeyvo-clients.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage(translateUi("ui.csvFileDownloaded"));
  }
  async function importResults(result: ReturnType<typeof parseClientsCsv>) {
    const existing = new Set(clients.map((item) => item.id));
    let saved = 0;
    for (const item of result.clients.filter((client) => !existing.has(client.id))) {
      if (await save(item)) saved++;
    }
    setMessage(
      `${saved} ${translateUi("ui.clientsAdded")} ${result.skipped + result.added - saved} ${translateUi("ui.rowsSkipped")}`,
    );
  }
  async function importCsv(file: File) {
    if (file.size > 1_000_000) {
      setMessage(translateUi("ui.theCsvFileMustBeUnder1"));
      return;
    }
    try {
      await importResults(parseClientsCsv(await file.text(), clients));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "CSV oxunmadı.");
    }
  }
  async function importText(text: string) {
    try {
      await importResults(parseClientsPaste(text, clients));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Məlumat oxunmadı.");
    }
  }
  if (clientsLoading) return <BusinessPageLoading />;
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-5 sm:px-7 sm:py-7">
      {clientError && (
        <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <LocalizedText value={clientError} />
        </p>
      )}
      <BusinessHeaderPortal slot="subtitle">
        <LocalizedText value={"ui.commonCustomerDatabaseVisitHistoryAndIndividual"} />
      </BusinessHeaderPortal>
      <BusinessHeaderPortal slot="actions">
        <BusinessHeaderButton variant="secondary" onClick={() => setTransferDialog("import")}>
          <Upload />
          <LocalizedText value={"ui.import"} />
        </BusinessHeaderButton>
        <BusinessHeaderButton variant="secondary" onClick={() => setTransferDialog("export")}>
          <Download />
          <LocalizedText value={"ui.export"} />
        </BusinessHeaderButton>
        <BusinessHeaderButton
          data-guide="clients.create"
          onClick={() => {
            setOpeningTab("info");
            setEditingId(null);
            setMessage("");
          }}
        >
          <Plus />
          <LocalizedText value={"ui.newClient"} />
        </BusinessHeaderButton>
      </BusinessHeaderPortal>

      <div className="min-w-0 sm:[&_.business-tabs]:w-full sm:[&_.business-tabs]:flex-wrap sm:[&_.business-tabs]:justify-start">
        <BusinessTabNav label={translateUi("ui.customerGroups")}>
          {tabs.map((item) => (
            <BusinessTabButton
              key={item.id}
              active={tab === item.id}
              count={item.count}
              onClick={() => {
                setTab(item.id);
                setPage(1);
              }}
            >
              <LocalizedText value={item.name} />
            </BusinessTabButton>
          ))}
        </BusinessTabNav>
      </div>
      {(tab === "due" || tab === "inactive") && (
        <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
          {translateUi(
            bookingError ? "calendar.loadError" : waiting ? "ui.loadingBookings" : "crm.returnHint",
          )}
        </p>
      )}
      <div className="flex min-w-0 gap-2">
        <label className="business-search-control flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3">
          <Search size={17} className="shrink-0 text-slate-400" />
          <input
            data-guide="clients.search"
            aria-label={translateUi("ui.searchForACustomer")}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder={translateUi("crm.search")}
            className="min-w-0 flex-1 bg-transparent text-sm outline-none"
          />
        </label>
        <BusinessFilterButton
          onClick={() => setFilterOpen(true)}
          count={Number(category !== "all") + Number(gender !== "all") + Number(sort !== "recent")}
        />
      </div>
      <ClientSummaryCards
        items={[
          {
            title: "Cəmi müştəri",
            value: String(clients.length),
            detail: `${clients.length} ${translateUi("ui.clients")}`,
            icon: UsersRound,
            tone: "bg-slate-100 text-slate-700",
            active: tab === "all",
            onClick: () => {
              setTab("all");
              setPage(1);
            },
          },
          {
            title: "Daimi və VIP",
            value: String(
              clients.filter((item) => item.category === "regular" || item.category === "vip").length,
            ),
            detail: `${clients.length ? Math.round((clients.filter((item) => item.category === "regular" || item.category === "vip").length / clients.length) * 100) : 0}% ${translateUi("ui.loyalty2")}`,
            icon: Star,
            tone: "bg-amber-50 text-amber-700",
            active: tab === "vip",
            onClick: () => {
              setTab("vip");
              setPage(1);
            },
          },
          {
            title: "Toplam gəlir",
            value: formatMoney(totalSpentAll),
            detail: translateUi("ui.totalCustomerSpending"),
            icon: Wallet,
            tone: "bg-emerald-50 text-emerald-700",
            active: sort === "spent_desc",
            onClick: () => {
              setSort("spent_desc");
              setPage(1);
            },
          },
          {
            title: "Orta qəbul çeki",
            value: formatMoney(totalVisitCount ? totalSpentAll / totalVisitCount : 0),
            detail: `${totalVisitCount} ${translateUi("ui.bookings")}`,
            icon: FileText,
            tone: "bg-blue-50 text-blue-700",
            active: sort === "visits_desc",
            onClick: () => {
              setSort("visits_desc");
              setPage(1);
            },
          },
        ]}
      />
      {(search || category !== "all" || gender !== "all" || sort !== "recent") && (
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="text-slate-400">
            <LocalizedText value={"ui.active3"} />
          </span>
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 px-2.5 py-1"
            >
              <LocalizedText value={"ui.search2"} /> {search}
              <X size={12} />
            </button>
          )}
          {category !== "all" && (
            <button
              type="button"
              onClick={() => setCategory("all")}
              className="flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-1"
            >
              <LocalizedText value={"ui.category3"} /> {translateUi(categoryLabels[category])}
              <X size={12} />
            </button>
          )}
          {gender !== "all" && (
            <button
              type="button"
              onClick={() => setGender("all")}
              className="flex items-center gap-1 rounded-xl border border-blue-200 bg-blue-50 px-2.5 py-1"
            >
              <LocalizedText value={"ui.gender2"} /> {translateUi(genderLabels[gender])}
              <X size={12} />
            </button>
          )}
          {sort !== "recent" && (
            <button
              type="button"
              onClick={() => setSort("recent")}
              className="flex items-center gap-1 rounded-xl border border-purple-200 bg-purple-50 px-2.5 py-1"
            >
              <LocalizedText value={"ui.ranking"} />{" "}
              {translateUi(
                (
                  {
                    recent: "Ən son ziyarət",
                    visits_desc: "Ziyarət sayı",
                    spent_desc: "Cəmi məbləğ",
                    name_asc: "Ad A–Z",
                    name_desc: "Ad Z–A",
                  } as Record<string, string>
                )[sort],
              )}
              <X size={12} />
            </button>
          )}
        </div>
      )}
      {transferDialog === "import" && (
        <ClientImportDialog
          onClose={() => setTransferDialog(null)}
          onImport={importCsv}
          onImportText={importText}
        />
      )}
      {transferDialog === "export" && (
        <ClientExportDialog onClose={() => setTransferDialog(null)} onDownload={downloadCsv} />
      )}
      {filterOpen && (
        <ClientFilterDialog
          category={category}
          setCategory={setCategory}
          gender={gender}
          setGender={setGender}
          sort={sort}
          setSort={setSort}
          setPage={setPage}
          onClose={() => setFilterOpen(false)}
        />
      )}
      <div className="hidden lg:block">
        <ClientTable clients={shown} onOpen={openProfile} onDelete={setDeleting} />
      </div>
      <ClientMobileList clients={shown} onOpen={openProfile} onDelete={setDeleting} />
      {!filtered.length && (
        <EmptyState
          title={translateUi("ui.noCustomerFound")}
          description={translateUi("ui.changeYourSearchOrFilters")}
          icon={UsersRound}
        />
      )}
      <BusinessPagination
        totalItems={filtered.length}
        currentPage={page}
        pageSize={pageSize}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
        itemFromLabel={translateUi("ui.fromTheCustomer")}
        onPageChange={setPage}
      />
      {editingId && !selected && (
        <p role="status" className="p-3 text-sm">
          {translateUi("crm.loading")}
        </p>
      )}
      {(editingId === null || (editingId && selected)) && (
        <ClientProfileDialog
          key={`${editingId ?? "new"}-${openingTab}`}
          client={selected}
          initialTab={openingTab}
          clients={clients}
          bookings={bookings}
          staff={staff}
          loyaltyData={loyaltyData}
          loyaltyIssues={loyaltyIssues}
          loyaltyServices={serviceData.services.filter(
            (service) => service.businessId === activeBusiness?.businessId,
          )}
          loyaltyError={loyaltyError}
          onIssueLoyalty={issueLoyalty}
          onRedeemLoyalty={redeemLoyalty}
          businessName={activeBusiness?.businessName ?? "Zeyvo"}
          serverBusinessId={activeBusiness?.businessId}
          onRefresh={refresh}
          onClose={() => setEditingId(undefined)}
          onSave={saveClient}
        />
      )}
      {deleting && (
        <BusinessDeleteDialog
          name={deleting.name}
          detail={translateUi("ui.visitsBalanceTransactionsNotesAndFilesWill")}
          onClose={() => setDeleting(null)}
          onDelete={remove}
        />
      )}
    </div>
  );
}
