import { useState } from "react";
import { useCustomerText } from "./locale/customerText";
export interface Options {
  slots?: string[];
  staff?: { id: string; name: string }[];
  selected?: string;
}
export interface Terms {
  alternate?: boolean;
  canExtend?: boolean;
  extensions?: { previous: string; until: string; reason: string; at: string; userId: number }[];
  from: string;
  until: string;
  duration: number;
  price: number;
  state: "pending" | "available" | "expired" | "scheduled" | "used";
  online: boolean;
  remaining: number;
  appointment?: string;
}
const button = "min-h-11 rounded-xl px-3 font-bold disabled:opacity-50 ";
export default function CorrectionPicker({
  terms: r,
  partner = false,
  extend,
  request,
  refresh,
}: {
  terms: Terms;
  partner?: boolean;
  extend?: (until: string, reason: string) => Promise<unknown>;
  request: (date: string, time?: string, staffId?: string) => Promise<Options>;
  refresh: () => Promise<unknown>;
}) {
  const t = useCustomerText();
  const [date, setDate] = useState(""),
    [time, setTime] = useState(""),
    [slots, setSlots] = useState<string[]>([]),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const [staff, setStaff] = useState<Options["staff"]>([]),
    [selected, select] = useState<string>(),
    [extending, show] = useState(false),
    [until, deadline] = useState(""),
    [reason, explain] = useState("");
  const moving = partner && r.state === "scheduled" && !!r.appointment;
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Baku" });
  const min = today > r.from ? today : r.from;
  const tomorrow = new Date(Date.parse(r.until) + 86400000).toISOString().slice(0, 10);
  const earliest = tomorrow > today ? tomorrow : today;
  const control = "min-h-11 min-w-0 w-full rounded-xl border border-slate-200 bg-white p-2 text-base";
  async function saveExtension() {
    if (!extend || busy) return;
    setBusy(true);
    try {
      await extend(until, reason.trim());
      setMessage("extended");
      show(false);
      deadline("");
      explain("");
      await refresh().catch(() => {});
    } catch {
      setMessage("failed");
    } finally {
      setBusy(false);
    }
  }
  async function load(day: string, chosen?: string, member = selected) {
    setDate(day);
    setMessage("");
    setTime("");
    setSlots([]);
    if (!day || day < min || day > r.until) return;
    setBusy(true);
    try {
      const data = await request(day, chosen, member);
      if (data.staff) setStaff(data.staff);
      if (data.selected) select(data.selected);
      if (chosen) {
        setMessage(moving ? "moved" : "saved");
        setDate("");
        await refresh().catch(() => {});
      } else if (data.slots?.length) setSlots(data.slots);
      else setMessage("empty");
    } catch {
      setMessage("error");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="w-full min-w-0 space-y-2 rounded-2xl bg-slate-50 p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-1 font-bold">
        <span>
          {t("corr.title")} · {r.price ? r.price + " ₼" : t("corr.free")} · {r.duration} {t("corr.min")}
        </span>
        <span className="rounded-full bg-violet-100 px-2 py-1 text-xs text-violet-900">
          {t("corr." + r.state)}
        </span>
      </div>
      <p className="text-xs text-slate-600">
        {[r.from, r.until].map((x) => x.split("-").reverse().join(".")).join(" – ")}
      </p>
      {r.remaining > 1 && (
        <p>
          {t("corr.remaining")} · {r.remaining}
        </p>
      )}
      {r.state === "available" && !partner && !r.online && <p>{t("corr.contact")}</p>}
      {partner && extend && r.canExtend && (
        <>
          {!!r.extensions?.length && (
            <details>
              <summary className="cursor-pointer py-3 font-semibold">{t("corr.history")}</summary>
              {r.extensions.map((e) => (
                <p key={e.until} className="mb-2 text-xs [overflow-wrap:anywhere]">
                  {e.previous} → {e.until} · #{e.userId} · {e.reason}
                </p>
              ))}
            </details>
          )}
          {["available", "scheduled", "expired"].includes(r.state) && (
            <button
              type="button"
              className={button + "bg-white text-slate-800"}
              disabled={busy}
              aria-expanded={extending}
              onClick={() => {
                show(!extending);
                setMessage("");
              }}
            >
              {t("corr.extend")}
            </button>
          )}
          {extending && (
            <div className="space-y-2">
              <label className="block">
                {t("corr.until")}
                <input
                  type="date"
                  disabled={busy}
                  min={earliest}
                  className={control + " appearance-none"}
                  value={until}
                  onChange={(e) => deadline(e.target.value)}
                />
              </label>
              <label className="block">
                {t("corr.reason")}
                <textarea
                  maxLength={300}
                  disabled={busy}
                  className={control}
                  value={reason}
                  onChange={(e) => explain(e.target.value)}
                />
              </label>
              <button
                type="button"
                disabled={!reason.trim() || until < earliest || busy}
                onClick={saveExtension}
                className={button + "w-full bg-brand-primary"}
              >
                {t("corr.confirm")}
              </button>
            </div>
          )}
        </>
      )}
      {!extending && (r.state === "available" || moving) && (partner || r.online) && message !== "saved" && (
        <>
          {!date ? (
            <button type="button" className={button + "bg-brand-primary"} onClick={() => load(min)}>
              {t(moving ? "corr.move" : partner ? "corr.book" : "corr.choose")}
            </button>
          ) : (
            <>
              {!!staff?.length && (
                <label className="block">
                  {t("corr.staff")}
                  <select
                    className={control}
                    disabled={busy}
                    value={selected}
                    onChange={(e) => {
                      select(e.target.value);
                      load(date, undefined, e.target.value);
                    }}
                  >
                    {staff.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  <span className="text-xs text-slate-500">{t("corr.fixed")}</span>
                </label>
              )}
              <input
                className="min-h-11 w-full min-w-0 appearance-none rounded-xl border border-slate-200 bg-white px-2 text-base"
                aria-label={t("corr.date")}
                type="date"
                disabled={busy}
                min={min}
                max={r.until}
                value={date}
                onChange={(e) => load(e.target.value)}
              />
              <button
                type="button"
                className={button + "bg-white"}
                disabled={busy}
                onClick={() => {
                  setDate("");
                  setMessage("");
                  select(undefined);
                  setStaff([]);
                }}
              >
                {t("ui.cancel2")}
              </button>
              <div className="grid max-h-44 grid-cols-[repeat(auto-fit,minmax(4.5rem,1fr))] gap-1 overflow-y-auto">
                {slots.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={button + (time === s ? "bg-brand-primary" : "bg-white")}
                    aria-pressed={time === s}
                    onClick={() => setTime(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
              {time && (
                <button
                  type="button"
                  className={button + "w-full bg-brand-primary"}
                  disabled={busy}
                  onClick={() => load(date, time)}
                >
                  {t("corr.confirm")} · {time}
                </button>
              )}
            </>
          )}
        </>
      )}
      <p role="status">{busy ? t("ui.loadingData") : message ? t("corr." + message) : ""}</p>
    </div>
  );
}
