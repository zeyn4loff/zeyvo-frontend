import CorrectionPicker from "../CorrectionPicker";
import { customerCorrection } from "./customerBookingsApi";
import { useEffect, useState } from "react";
import { useCustomer } from "./useCustomer";
import type { Booking } from "./CustomerContext";
import { getPublicSalons } from "../marketplace/publicCatalog";
import { submitCustomerReview } from "../marketplace/customerReviewsApi";
import { fetchAvailableSlots } from "./onlineBookingApi";
import { useCustomerText } from "../locale/customerText";
import { showToast } from "@/components/common/toast";

const btn = "min-h-11 rounded-xl px-3 text-xs font-bold disabled:opacity-50 ";
const primary = btn + "bg-brand-primary";
const secondary = btn + "bg-slate-100";
const field = "min-h-11 min-w-0 w-full rounded-xl border border-slate-200 px-2 text-base";
export default function VisitActions({
  booking: b,
  group,
  now,
}: {
  booking: Booking;
  now: number;
  group: string;
}) {
  const { refreshVisits, openBooking, cancelBooking, rescheduleBooking } = useCustomer(),
    ct = useCustomerText();
  const [mode, setMode] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [date, setDate] = useState(b.date),
    [time, setTime] = useState(""),
    [slots, setSlots] = useState<string[] | null>(null);
  const [comment, setComment] = useState(""),
    [rating, setRating] = useState(5),
    [sent, setSent] = useState(false);
  const { businessId, branchId, partnerServiceId, staffId } = b;
  const change = group === "upcoming" && b.canChange === true;
  const canMove = change && businessId && branchId && partnerServiceId && staffId && b.startsAt;
  useEffect(() => {
    if (mode !== "move" || !date || !businessId || !branchId || !partnerServiceId || !staffId) return;
    let active = true;
    (b.correctionOf
      ? customerCorrection(b.id, date).then((res) => (res.slots ?? []).map((time) => ({ staffId, time })))
      : fetchAvailableSlots(businessId, branchId, partnerServiceId, date, staffId)
    )
      .then((list) => {
        if (active)
          setSlots(
            list
              .filter((s) => s.staffId === staffId && !(date === b.date && s.time === b.time))
              .map((s) => s.time),
          );
      })
      .catch(() => {
        if (active) setError(ct("sync.failed"));
      });
    return () => {
      active = false;
    };
  }, [b.id, b.correctionOf, b.date, b.time, mode, date, businessId, branchId, partnerServiceId, staffId, ct]);
  function select(next: string) {
    setError("");
    setMode(next);
    setTime("");
    setSlots(null);
  }
  function repeat() {
    const salon = getPublicSalons().find((s) => businessId && s.partner?.businessId === businessId);
    const branch = salon?.branches?.find((v) => v.id === branchId);
    const master = salon?.isIndividual
      ? salon.specialists?.[0]
      : salon?.specialists?.find((v) => staffId && v.partnerStaffId === staffId);
    const service = salon?.services.find((v) => partnerServiceId && v.partnerServiceId === partnerServiceId);
    if (
      !salon ||
      salon.paused ||
      !branch ||
      branch.paused ||
      !service ||
      (staffId && (!master || (master.partnerStaffId && master.partnerStaffId !== staffId))) ||
      (master?.partnerBranchId && master.partnerBranchId !== branch.id) ||
      (staffId && service.staffIds?.length && !service.staffIds.includes(staffId))
    )
      return setError(ct("visits.unavailable"));
    openBooking(salon, master, service, undefined, branch);
  }
  async function submit() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (mode === "cancel" && change) {
        const issue = await cancelBooking(b.id);
        if (issue) throw Error(issue);
        showToast(ct("ui.bookingCancelled"));
      } else if (mode === "move" && canMove && b.startsAt && time) {
        await rescheduleBooking(b.id, date, time, b.startsAt);
        showToast(ct("visits.moved"));
      } else if (mode === "review" && b.status === "Tamamlandı") {
        await submitCustomerReview(b.id, "business", rating, comment.trim());
        setSent(true);
        showToast(ct("visits.sent"));
      }
      select("");
    } catch (e) {
      setError(e instanceof Error ? e.message : ct("sync.failed"));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex flex-wrap gap-2">
      {b.correctionOf && <strong className="rounded-xl bg-violet-100 px-3 py-2">{ct("corr.title")}</strong>}
      {b.correction && b.correction.state !== "pending" && (
        <CorrectionPicker
          key={b.id}
          terms={b.correction}
          request={(date, time, staffId) => customerCorrection(b.id, date, time, staffId)}
          refresh={refreshVisits}
        />
      )}
      {!mode && (
        <>
          {canMove && (
            <button type="button" className={primary} onClick={() => select("move")}>
              {ct("visits.move")}
            </button>
          )}
          {change && (
            <button type="button" className={btn + "text-rose-700"} onClick={() => select("cancel")}>
              {ct("ui.cancelBooking")}
            </button>
          )}
          {!b.correctionOf && group !== "upcoming" && (
            <button type="button" className={primary} onClick={repeat}>
              {ct("visits.repeat")}
            </button>
          )}
          {b.status === "Tamamlandı" && !b.reviewed && !sent && (
            <button type="button" className={secondary} onClick={() => select("review")}>
              {ct("visits.review")}
            </button>
          )}
        </>
      )}
      {mode && (
        <fieldset disabled={busy} className="w-full min-w-0 space-y-2 text-sm">
          {mode === "cancel" && <strong>{ct("visits.confirm")}</strong>}
          {mode === "move" && (
            <>
              <p>{ct("visits.again")}</p>
              <input
                className={field}
                type="date"
                aria-label={ct("visits.move")}
                value={date}
                min={new Date(now + 14400000).toISOString().slice(0, 10)}
                onChange={(e) => {
                  setDate(e.target.value);
                  select("move");
                }}
              />
              <div className="grid grid-cols-3 gap-1">
                {slots?.map((t) => (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={time === t}
                    className={time === t ? primary : secondary}
                    onClick={() => setTime(t)}
                  >
                    {t}
                  </button>
                ))}
              </div>
              {date && !error && !slots?.length && <p role="status">{slots ? ct("visits.noSlots") : "…"}</p>}
            </>
          )}
          {mode === "review" && (
            <>
              <select
                className={field}
                aria-label={ct("visits.review")}
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} ★
                  </option>
                ))}
              </select>
              <textarea
                aria-label={ct("visits.review")}
                placeholder={ct("visits.review")}
                maxLength={3000}
                className={field}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="button" className={secondary} onClick={() => select("")}>
              {ct("visits.back")}
            </button>
            <button
              type="button"
              className={mode === "cancel" ? btn + "bg-rose-600 text-white" : primary}
              disabled={
                mode === "move" ? !time || !canMove : mode === "review" ? comment.trim().length < 3 : !change
              }
              onClick={submit}
            >
              {ct(mode === "cancel" ? "ui.cancelBooking" : "visits.submit")}
            </button>
          </div>
        </fieldset>
      )}
      {error && (
        <p className="w-full text-sm text-rose-700" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
