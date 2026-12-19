import ResponsiveTable from "../components/ResponsiveTable";
import { useState } from "react";
import { CircleCheck, CircleDollarSign, Pencil, Search, TrendingUp, UsersRound } from "lucide-react";
import MarketingMetrics, { type MarketingMetric } from "./MarketingMetrics";
import BusinessFormDialog from "../components/BusinessFormDialog";
import BusinessPagination from "../components/BusinessPagination";
import type { ReferralSettings } from "./marketing";
import LocalizedText from "@/features/locale/LocalizedText";
import { useCustomerText } from "@/features/locale/customerText";

export default function MarketingReferral({
  settings,
  onSave,
  serverMode = false,
}: {
  settings: ReferralSettings;
  onSave: (settings: ReferralSettings) => void;
  serverMode?: boolean;
}) {
  const translateUi = useCustomerText();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(settings);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [error, setError] = useState("");
  const people = settings.referrers ?? [];
  const shown = people.filter((person) =>
    `${person.clientName} ${person.code} ${person.phone}`
      .toLocaleLowerCase("az-AZ")
      .includes(query.trim().toLocaleLowerCase("az-AZ")),
  );
  const totalInvited = people.reduce((sum, person) => sum + person.invitedCount, 0);
  const totalSuccessful = people.reduce((sum, person) => sum + person.successfulCount, 0);
  const totalBonus = people.reduce((sum, person) => sum + person.earnedBonus, 0);
  const metrics: MarketingMetric[] = [
    {
      title: "Cəmi dəvətlər",
      value: totalInvited,
      unit: "nəfər",
      detail: "Dəvət kodu ilə qeydiyyat",
      icon: UsersRound,
      tone: "purple",
    },
    {
      title: "Uğurlu satışlar",
      value: totalSuccessful,
      unit: "müştəri",
      detail: "İlk ödənişli alış",
      icon: CircleCheck,
      tone: "emerald",
      valueClassName: "text-emerald-700",
    },
    {
      title: "Hesablanmış bonuslar",
      value: `${totalBonus.toFixed(2)} ₼`,
      unit: "",
      detail: "Keşbek balansına əlavə edildi",
      icon: CircleDollarSign,
      tone: "blue",
    },
    {
      title: "Dönüşüm nisbəti",
      value: `${totalInvited ? Math.round((totalSuccessful / totalInvited) * 100) : 0}%`,
      unit: "",
      detail: "Dəvətin real müştəriyə çevrilməsi",
      icon: TrendingUp,
      tone: "amber",
    },
  ];

  function save() {
    if (
      draft.referrerReward < 1 ||
      draft.refereeDiscount < 1 ||
      draft.refereeDiscount > 100 ||
      draft.minOrder < 0
    ) {
      setError("Dəyərləri düzgün daxil edin.");
      return;
    }
    onSave(draft);
    setEditing(false);
    setError("");
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-r from-slate-900 to-slate-800 p-5 text-white shadow-xs md:flex-row md:items-center">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${settings.enabled ? "border-emerald-500/30 bg-emerald-500/20 text-emerald-300" : "border-rose-500/30 bg-rose-500/20 text-rose-300"}`}
            >
              {serverMode
                ? settings.enabled
                  ? translateUi("ui.theRulesHaveBeenKept")
                  : translateUi("ui.rulesDisabled")
                : settings.enabled
                  ? translateUi("ui.programActive")
                  : translateUi("ui.disabled")}
            </span>
            <h3 className="text-sm font-bold sm:text-base">
              <LocalizedText value={"ui.bringAFriendReferralProgram"} />
            </h3>
          </div>
          <p className="text-xs text-slate-300">
            <LocalizedText value={"ui.invitingCustomer"} />{" "}
            <strong className="font-mono text-brand-primary">
              {settings.referrerReward.toFixed(2)} ₼ <LocalizedText value={"ui.bonus2"} />
            </strong>{" "}
            <LocalizedText value={"ui.invitedFriend"} />{" "}
            <strong className="font-mono text-brand-primary">
              {settings.refereeDiscount}
              <LocalizedText value={"ui.discount2"} />
            </strong>{" "}
            <LocalizedText value={"ui.minOrder"} /> {settings.minOrder.toFixed(0)} ₼)
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setDraft(settings);
            setEditing(true);
          }}
          className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-2 self-start rounded-xl bg-brand-primary px-4 text-xs font-bold text-slate-900 md:self-auto"
        >
          <Pencil size={14} /> <LocalizedText value={"ui.editRules"} />
        </button>
      </section>

      <MarketingMetrics items={metrics} />

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:p-5">
          <div>
            <h4 className="text-sm font-bold text-slate-900">
              <LocalizedText value={"ui.activeReferralCustomers"} />
            </h4>
            <p className="text-xs text-slate-400">
              <LocalizedText value={"ui.listOfCustomersWhoInviteTheirFriends"} />
            </p>
          </div>
          <label className="flex h-9 w-full min-w-0 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 sm:w-64">
            <Search size={16} className="shrink-0 text-slate-400" />
            <input
              aria-label={translateUi("ui.referralSearch")}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
              placeholder={translateUi("ui.searchByCustomerNameOrCode")}
              className="min-w-0 flex-1 bg-transparent text-xs font-medium outline-none"
            />
          </label>
        </div>
        <div className="max-w-full overflow-x-auto">
          <ResponsiveTable className="w-full min-w-[750px] text-left text-xs text-slate-600">
            <thead className="bg-slate-50 font-semibold text-slate-500">
              <tr>
                <th className="whitespace-nowrap px-4 py-3 sm:px-5">
                  <LocalizedText value={"ui.customer"} />
                </th>
                <th className="whitespace-nowrap px-4 py-3">
                  <LocalizedText value={"ui.referralCode"} />
                </th>
                <th className="whitespace-nowrap px-4 py-3">
                  <LocalizedText value={"ui.numberOfInvitations"} />
                </th>
                <th className="whitespace-nowrap px-4 py-3">
                  <LocalizedText value={"ui.successfulPurchase"} />
                </th>
                <th className="whitespace-nowrap px-4 py-3">
                  <LocalizedText value={"ui.bonusEarned"} />
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-right sm:px-5">
                  <LocalizedText value={"ui.lastInvitation"} />
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {shown.slice((page - 1) * pageSize, page * pageSize).map((person) => (
                <tr key={person.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3.5 sm:px-5">
                    <strong className="block text-xs text-slate-900">{person.clientName}</strong>
                    <span className="font-mono text-[11px] font-normal text-slate-400">{person.phone}</span>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="inline-flex rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono font-bold text-slate-800">
                      {person.code}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 font-mono font-bold text-slate-900">
                    {person.invitedCount} <LocalizedText value={"ui.persons"} />
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="inline-flex rounded border border-emerald-200/60 bg-emerald-50 px-2 py-0.5 font-mono font-bold text-emerald-700">
                      {person.successfulCount} <LocalizedText value={"ui.persons"} />
                    </span>
                  </td>
                  <td className="px-4 py-3.5 font-mono font-bold text-slate-900">
                    {person.earnedBonus.toFixed(2)} ₼
                  </td>
                  <td className="px-4 py-3.5 text-right sm:px-5">{person.lastInviteDate}</td>
                </tr>
              ))}
              {shown.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-xs text-slate-400">
                    <LocalizedText value={"ui.noMatchingReferrals"} />
                  </td>
                </tr>
              )}
            </tbody>
          </ResponsiveTable>
        </div>
        <BusinessPagination
          totalItems={shown.length}
          currentPage={page}
          pageSize={pageSize}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
          itemFromLabel={translateUi("ui.fromTheCustomer")}
          onPageChange={setPage}
        />
      </section>

      {editing && (
        <BusinessFormDialog
          title={translateUi("ui.referralProgramRules")}
          description={translateUi("ui.bringAFriendBonusAndDiscountTerms")}
          size="compact"
          mobileSheet
          onClose={() => setEditing(false)}
        >
          <form
            onSubmit={(event) => {
              event.preventDefault();
              save();
            }}
            className="space-y-4 text-xs"
          >
            <label className="block space-y-1 font-bold text-slate-700">
              <span>
                <LocalizedText value={"ui.programStatus"} />
              </span>
              <select
                value={String(draft.enabled)}
                onChange={(event) => setDraft({ ...draft, enabled: event.target.value === "true" })}
                className="h-10 w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50 px-3 font-semibold text-slate-900 focus:border-black focus:bg-white focus:outline-none"
              >
                <option value="true">{translateUi("ui.programActive")}</option>
                <option value="false">{translateUi("ui.programInactive")}</option>
              </select>
            </label>
            {(
              [
                [
                  "referrerReward",
                  "Dəvət edən müştəriyə bonus (₼)",
                  "Dostu ilk POS alışını edəndə balansına əlavə edilir",
                  1,
                  0.5,
                ],
                [
                  "refereeDiscount",
                  "Dəvət olunan dostuna ilk endirim (%)",
                  "İlk sifarişində tətbiq olunacaq endirim faizi",
                  1,
                  1,
                ],
                ["minOrder", "Minimum sifariş məbləği (₼)", "", 0, 1],
              ] as const
            ).map(([key, label, hint, min, step]) => (
              <label key={key} className="block space-y-1 font-bold text-slate-700">
                <span>
                  <LocalizedText value={label} />
                </span>
                <input
                  type="number"
                  required
                  min={min}
                  max={key === "refereeDiscount" ? 100 : undefined}
                  step={step}
                  value={draft[key]}
                  onChange={(event) => setDraft({ ...draft, [key]: Number(event.target.value) })}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono font-bold text-slate-900 focus:border-black focus:bg-white focus:outline-none"
                />
                {hint && (
                  <span className="block text-[11px] font-normal text-slate-400">
                    <LocalizedText value={hint} />
                  </span>
                )}
              </label>
            ))}
            {error && (
              <p role="alert" className="text-xs text-rose-600">
                <LocalizedText value={error} />
              </p>
            )}
            <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="h-10 rounded-xl bg-slate-100 px-4 font-bold"
              >
                <LocalizedText value={"ui.cancel"} />
              </button>
              <button type="submit" className="h-10 rounded-xl bg-brand-primary px-4 font-bold">
                <LocalizedText value={"ui.save"} />
              </button>
            </div>
          </form>
        </BusinessFormDialog>
      )}
    </div>
  );
}
