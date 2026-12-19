import ResponsiveTable from "../components/ResponsiveTable";
import { useState } from "react";
import { MessageSquare, Search, Star, Trash2, UsersRound, BadgeCheck } from "lucide-react";
import MarketingMetrics, { type MarketingMetric } from "./MarketingMetrics";
import BusinessDeleteDialog from "../components/BusinessDeleteDialog";
import BusinessFormDialog from "../components/BusinessFormDialog";
import BusinessPagination from "../components/BusinessPagination";
import BusinessFilterButton from "../components/BusinessFilterButton";
import { ReviewReplyDialog } from "./MarketingPanels";
import type { Review } from "./marketing";
import LocalizedText from "@/features/locale/LocalizedText";
import { useCustomerText } from "@/features/locale/customerText";

export default function ReviewsPanel({
  reviews,
  onChange,
}: {
  reviews: Review[];
  onChange: (items: Review[]) => boolean | Promise<boolean>;
}) {
  const translateUi = useCustomerText();
  const [query, setQuery] = useState("");
  const [rating, setRating] = useState("all");
  const [replyStatus, setReplyStatus] = useState("all");
  const [filterOpen, setFilterOpen] = useState(false);
  const [replying, setReplying] = useState<Review | null>(null);
  const [reply, setReply] = useState("");
  const [deleting, setDeleting] = useState<Review | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const filtered = reviews.filter(
    (review) =>
      (rating === "all" || (rating === "low" ? review.rating <= 3 : review.rating === Number(rating))) &&
      (replyStatus === "all" || (replyStatus === "replied" ? !!review.reply.trim() : !review.reply.trim())) &&
      `${review.clientName} ${review.serviceName} ${review.comment}`
        .toLocaleLowerCase("az-AZ")
        .includes(query.trim().toLocaleLowerCase("az-AZ")),
  );
  const average = reviews.length
    ? (reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1)
    : "0";
  const metrics: MarketingMetric[] = [
    {
      title: "Cəmi rəylər",
      value: reviews.length,
      unit: "ədəd",
      detail: "Müştəri rəylərinin ümumi sayı",
      icon: MessageSquare,
      tone: "purple",
    },
    {
      title: "Orta reytinq",
      value: average,
      unit: "/ 5",
      detail: "Müştəri qiymətləndirməsi",
      icon: Star,
      tone: "amber",
    },
    {
      title: "Təsdiq gözləyən rəylər",
      value: reviews.filter((r) => r.status === "pending").length,
      unit: "ədəd",
      detail: "Yoxlanılmalı rəylər",
      icon: BadgeCheck,
      tone: "emerald",
    },
    {
      title: "Cavablandırılanlar",
      value: reviews.filter((r) => r.reply.trim()).length,
      unit: "ədəd",
      detail: "Biznes tərəfindən cavablandırılıb",
      icon: UsersRound,
      tone: "blue",
    },
  ];
  return (
    <section className="space-y-6">
      <MarketingMetrics items={metrics} />
      <div className="flex min-w-0 gap-2">
        <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3.5 shadow-sm">
          <Search size={16} className="shrink-0 text-slate-400" />
          <input
            aria-label={translateUi("ui.searchInReviews")}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder={translateUi("ui.searchByCustomerNameServiceOrReview")}
            className="min-w-0 flex-1 bg-transparent text-xs outline-none"
          />
        </label>
        <BusinessFilterButton
          onClick={() => setFilterOpen(true)}
          count={Number(rating !== "all") + Number(replyStatus !== "all")}
        />
      </div>
      {(query || rating !== "all" || replyStatus !== "all") && (
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="text-slate-400">
            <LocalizedText value={"ui.active3"} />
          </span>
          {rating !== "all" && (
            <button
              type="button"
              onClick={() => setRating("all")}
              className="rounded-xl bg-amber-50 px-2.5 py-1"
            >
              <LocalizedText value={"ui.rating2"} /> {rating} ×
            </button>
          )}
          {replyStatus !== "all" && (
            <button
              type="button"
              onClick={() => setReplyStatus("all")}
              className="rounded-xl bg-amber-50 px-2.5 py-1"
            >
              {replyStatus === "replied" ? translateUi("ui.answered") : translateUi("ui.unanswered")} ×
            </button>
          )}
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="rounded-xl bg-slate-100 px-2.5 py-1"
            >
              <LocalizedText value={"ui.search2"} /> {query} ×
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setRating("all");
              setReplyStatus("all");
            }}
            className="text-rose-600 underline"
          >
            <LocalizedText value={"ui.resetAll"} />
          </button>
        </div>
      )}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <ResponsiveTable className="w-full min-w-[960px] text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50 text-slate-500">
              <tr>
                {[
                  "Müştəri",
                  "Xidmət / məhsul",
                  "Qiymətləndirmə",
                  "Rəy və cavab",
                  "Tarix",
                  "Əməliyyatlar",
                ].map((title) => (
                  <th key={title} className="whitespace-nowrap px-4 py-3">
                    <LocalizedText value={title} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.slice((page - 1) * pageSize, page * pageSize).map((review) => (
                <tr key={review.id}>
                  <td className="whitespace-nowrap px-4 py-3.5">
                    <strong className="block">{review.clientName}</strong>
                    {review.status !== "published" && (
                      <span className="text-[11px] font-semibold text-rose-600">
                        <LocalizedText
                          value={review.status === "pending" ? "ui.awaitingConfirmation3" : "ui.hidden"}
                        />
                      </span>
                    )}
                    <span className="font-mono text-[11px] text-slate-400">{review.phone ?? "—"}</span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5">
                    <strong className="block">{review.serviceName}</strong>
                    <span className="text-[11px] text-slate-400">
                      <LocalizedText value={"ui.specialist"} /> {review.masterName ?? "—"}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5">
                    <span className="inline-flex items-center gap-0.5 font-bold text-amber-600">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          size={14}
                          fill={star <= review.rating ? "currentColor" : "none"}
                          className={star <= review.rating ? "text-amber-500" : "text-slate-200"}
                        />
                      ))}
                      <span className="ml-1 text-slate-800">{review.rating}.0</span>
                    </span>
                  </td>
                  <td className="max-w-80 px-4 py-3.5">
                    <p className="text-slate-800 italic">“{review.comment}”</p>
                    {review.reply ? (
                      <p className="mt-1.5 rounded-lg border border-slate-200 bg-slate-50 p-2 text-[11px] text-slate-600">
                        <strong className="block text-slate-800">
                          <LocalizedText value={"ui.hallSAnswer"} />
                        </strong>
                        {review.reply}
                      </p>
                    ) : (
                      <span className="mt-1 block text-[11px] text-amber-700">
                        <LocalizedText
                          value={
                            review.status === "pending" ? "ui.awaitingConfirmation3" : "ui.awaitingAResponse"
                          }
                        />
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 font-mono text-slate-500">
                    {review.date.slice(0, 10).split("-").reverse().join(".")}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right">
                    {review.status === "pending" && (
                      <button
                        type="button"
                        onClick={() => {
                          void Promise.resolve(
                            onChange(
                              reviews.map((item) =>
                                item.id === review.id ? { ...item, status: "published" } : item,
                              ),
                            ),
                          );
                        }}
                        className="min-h-9 rounded-lg bg-emerald-100 px-2.5 text-xs font-bold text-emerald-800"
                      >
                        {translateUi("ui.confirm")}
                      </button>
                    )}
                    {review.status === "published" && (
                      <button
                        type="button"
                        onClick={() => {
                          setReplying(review);
                          setReply(review.reply);
                        }}
                        aria-label={`${review.clientName} ${translateUi("ui.replyToReview")}`}
                        className={`min-h-9 cursor-pointer rounded-lg px-2.5 text-xs font-bold ${review.reply ? "bg-slate-100 text-slate-700 hover:bg-slate-200" : "bg-brand-primary text-slate-900 hover:brightness-95"}`}
                      >
                        {review.reply ? translateUi("ui.editAnswer") : translateUi("ui.reply")}
                      </button>
                    )}
                    {review.status === "pending" && (
                      <button
                        type="button"
                        onClick={() => {
                          void Promise.resolve(
                            onChange(
                              reviews.map((item) =>
                                item.id === review.id ? { ...item, status: "hidden" } : item,
                              ),
                            ),
                          );
                        }}
                        className="min-h-9 rounded-lg bg-rose-50 px-2.5 text-xs font-bold text-rose-700"
                      >
                        {translateUi("ui.reject")}
                      </button>
                    )}
                    {review.status === "published" && (
                      <button
                        type="button"
                        onClick={() => setDeleting(review)}
                        aria-label={`${review.clientName} ${translateUi("ui.hideReview")}`}
                        className="inline-flex size-9 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <MessageSquare className="mx-auto mb-2" size={20} />
                    <LocalizedText value={"ui.noReviewsFound"} />
                  </td>
                </tr>
              )}
            </tbody>
          </ResponsiveTable>
        </div>
        <BusinessPagination
          totalItems={filtered.length}
          currentPage={page}
          pageSize={pageSize}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
          itemFromLabel={translateUi("ui.fromFeedback")}
          onPageChange={setPage}
        />
      </div>
      {filterOpen && (
        <ReviewFilterDialog
          rating={rating}
          status={replyStatus}
          onClose={() => setFilterOpen(false)}
          onApply={(nextRating, nextStatus) => {
            setRating(nextRating);
            setReplyStatus(nextStatus);
            setPage(1);
            setFilterOpen(false);
          }}
        />
      )}
      {replying && (
        <ReviewReplyDialog
          reply={reply}
          onChange={setReply}
          onClose={() => setReplying(null)}
          onSave={() => {
            void Promise.resolve(
              onChange(
                reviews.map((item) => (item.id === replying.id ? { ...item, reply: reply.trim() } : item)),
              ),
            ).then((saved) => {
              if (saved) setReplying(null);
            });
          }}
        />
      )}
      {deleting && (
        <BusinessDeleteDialog
          name={`${deleting.clientName} rəyi`}
          onClose={() => setDeleting(null)}
          onDelete={() => {
            void Promise.resolve(
              onChange(
                reviews.map((item) => (item.id === deleting.id ? { ...item, status: "hidden" } : item)),
              ),
            ).then((saved) => {
              if (saved) setDeleting(null);
            });
          }}
        />
      )}
    </section>
  );
}

function ReviewFilterDialog({
  rating,
  status,
  onApply,
  onClose,
}: {
  rating: string;
  status: string;
  onApply: (rating: string, status: string) => void;
  onClose: () => void;
}) {
  const translateUi = useCustomerText();
  const [draftRating, setDraftRating] = useState(rating);
  const [draftStatus, setDraftStatus] = useState(status);
  return (
    <BusinessFormDialog title={translateUi("ui.feedbackFilters")} size="medium" onClose={onClose}>
      <p className="mb-4 text-xs text-slate-500">
        <LocalizedText value={"ui.selectionByRatingAndResponseStatus"} />
      </p>
      {[
        [
          "Qiymətləndirmə",
          [
            ["all", "Hamısı"],
            ["5", "5 ulduz"],
            ["4", "4 ulduz"],
            ["low", "3 və aşağı"],
          ],
          draftRating,
          setDraftRating,
        ],
        [
          "Cavab statusu",
          [
            ["all", "Hamısı"],
            ["replied", "Cavablandırılıb"],
            ["pending", "Cavabsız"],
          ],
          draftStatus,
          setDraftStatus,
        ],
      ].map(([title, options, current, update]) => (
        <fieldset key={title as string} className="mb-4">
          <legend className="mb-1.5 text-xs font-bold">
            <LocalizedText value={title as string} />
          </legend>
          <div className="grid grid-cols-3 gap-2">
            {(options as string[][]).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={current === value}
                onClick={() => (update as (value: string) => void)(value)}
                className={`min-h-11 rounded-xl border p-2 text-xs font-semibold ${current === value ? "border-slate-900 bg-white shadow-sm" : "border-slate-200 bg-slate-50"}`}
              >
                <LocalizedText value={label} />
              </button>
            ))}
          </div>
        </fieldset>
      ))}
      <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
        <button
          type="button"
          onClick={() => {
            setDraftRating("all");
            setDraftStatus("all");
          }}
          className="px-3 text-xs font-bold text-rose-600"
        >
          <LocalizedText value={"ui.reset"} />
        </button>
        <button
          type="button"
          onClick={onClose}
          className="min-h-10 rounded-xl bg-slate-100 px-4 text-xs font-bold"
        >
          <LocalizedText value={"ui.close"} />
        </button>
        <button
          type="button"
          onClick={() => onApply(draftRating, draftStatus)}
          className="min-h-10 rounded-xl bg-slate-900 px-4 text-xs font-bold text-white"
        >
          <LocalizedText value={"ui.showResults"} />
        </button>
      </div>
    </BusinessFormDialog>
  );
}
