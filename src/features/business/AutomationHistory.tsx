import { ChevronDown, History as HistoryIcon } from "lucide-react";
import { useState, useEffect } from "react";
import { partnerGet, partnerPost } from "./api/client";
import { useWaText } from "./automationText";
type Row = {
  id: string;
  phone: string;
  date: string;
  kind: string;
  status: string;
  reason?: string;
  retry: boolean;
};
type Page = { items: Row[]; more: boolean };
const button = "min-h-11 rounded-xl bg-slate-100 px-3 font-semibold disabled:opacity-50";
export function AutomationHistory({ url }: { url: string }) {
  const t = useWaText(),
    [open, toggle] = useState(false);
  return (
    <div className="min-w-0">
      <button
        type="button"
        className={button + " inline-flex max-w-full items-center gap-2 text-left"}
        aria-expanded={open}
        onClick={() => toggle(!open)}
      >
        <HistoryIcon size={16} />
        {t("history")}
        <ChevronDown size={16} className={open ? "rotate-180" : ""} />
      </button>
      {open && <History url={url} />}
    </div>
  );
}
function History({ url }: { url: string }) {
  const t = useWaText(),
    [page, setPage] = useState(1),
    [filter, setFilter] = useState(""),
    [refresh, reload] = useState(0),
    [busy, setBusy] = useState(false),
    [msg, say] = useState("");
  const path = url + "?history=1&page=" + page + (filter ? "&status=" + filter : "");
  const key = path + ":" + refresh;
  const [loaded, setLoaded] = useState<{ key: string; data?: Page }>();
  const data = loaded?.key === key ? loaded.data : undefined;
  const status = (s: string) => t(s === "failed" ? "failure" : s);
  useEffect(() => {
    let active = true;
    partnerGet<Page>(path)
      .then((data) => {
        if (active) setLoaded({ key, data });
      })
      .catch(() => {
        if (active) setLoaded({ key });
      });
    return () => {
      active = false;
    };
  }, [path, key]);
  async function retry(id: string) {
    setBusy(true);
    say("");
    try {
      await partnerPost(url, { retry: id });
      say("requeued");
      reload((v) => v + 1);
    } catch {
      say("error");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="mt-3 min-w-0 space-y-2 break-words text-xs">
      <div className="flex flex-wrap gap-2">
        <select
          className="min-h-11 min-w-0 max-w-full flex-1 rounded-xl border border-slate-200 px-2 text-base"
          aria-label={t("any")}
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            setPage(1);
            say("");
          }}
        >
          <option value="">{t("any")}</option>
          {["pending", "queued", "sending", "sent", "delivered", "read", "failed", "skipped"].map((s) => (
            <option key={s} value={s}>
              {status(s)}
            </option>
          ))}
        </select>
        <button
          type="button"
          className={button}
          onClick={() => {
            say("");
            reload((v) => v + 1);
          }}
        >
          {t("reload")}
        </button>
      </div>
      <p className="text-slate-500">{t("historyTime")}</p>
      {msg && <p role="status">{t(msg)}</p>}
      {!data ? (
        <p role="status">{t(loaded?.key === key ? "error" : "loading")}</p>
      ) : !data.items.length ? (
        <p>{t("empty")}</p>
      ) : (
        data.items.map((r) => (
          <article className="space-y-2 rounded-2xl border border-slate-200 p-3" key={r.id}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong>{t(r.kind)}</strong>
              <span className={r.status === "failed" ? "text-rose-700" : "text-slate-600"}>
                {status(r.status)}
              </span>
            </div>
            <p className="text-slate-500">
              {r.phone} · {r.date}
            </p>
            {r.reason === "offline" && <p>{t("offline")}</p>}
            {r.retry && (
              <button
                type="button"
                disabled={busy}
                className="min-h-11 w-full rounded-xl bg-brand-primary px-3 font-semibold text-slate-950 disabled:opacity-50"
                onClick={() => void retry(r.id)}
              >
                {t("retry")}
              </button>
            )}
          </article>
        ))
      )}
      <div className="flex flex-wrap items-center justify-between gap-1">
        <button type="button" className={button} disabled={page === 1} onClick={() => setPage(page - 1)}>
          {t("prev")}
        </button>
        {page}
        <button type="button" className={button} disabled={!data?.more} onClick={() => setPage(page + 1)}>
          {t("next")}
        </button>
      </div>
    </div>
  );
}
