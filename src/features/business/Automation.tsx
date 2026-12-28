import { useCustomerText } from "@/features/locale/customerText";
import { AutomationHistory } from "./AutomationHistory";
import { useState, useEffect } from "react";
import { ChevronDown, MessageCircle, RotateCcw, Plus } from "lucide-react";
import { partnerGet, partnerPost, businessPath, PartnerApiError } from "./api/client";
import { useWaText } from "./automationText";
import { useLanguage } from "@/features/locale/language";
type Settings = {
  enabled: Record<string, boolean>;
  templates: Record<string, string>;
  language: string;
  inactive: number;
  days: Record<string, number>;
};
type Data = {
  days: Record<string, number>;
  settings: Settings | null;
  defaults: Record<string, Record<string, string>>;
  services: { id: string; name: string }[];
  failed: number;
};
const input =
  "min-h-11 min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 text-base text-slate-900 focus:ring-2 focus:ring-brand-primary";
export function Consent({ id, client }: { id: string; client: string }) {
  const t = useWaText(),
    url = businessPath(id, "automation");
  const [value, set] = useState<boolean>(),
    [busy, lock] = useState(false),
    [err, error] = useState(false);
  useEffect(() => {
    let live = true;
    partnerGet<{ allowed: boolean }>(url + "?clientId=" + encodeURIComponent(client))
      .then((d) => {
        if (live) set(d.allowed);
      })
      .catch((e) => {
        if (live && e.status !== 403) error(true);
      });
    return () => {
      live = false;
    };
  }, [url, client]);
  return (
    <>
      {value !== undefined && (
        <label className="flex min-h-12 items-center gap-3 rounded-xl bg-slate-50 p-3 text-sm font-medium">
          <input
            type="checkbox"
            className="size-5 shrink-0 accent-lime-600"
            checked={value}
            disabled={busy}
            onChange={async () => {
              lock(true);
              error(false);
              try {
                const d = await partnerPost<{ allowed: boolean }>(url, { clientId: client, allowed: !value });
                set(d.allowed);
              } catch {
                error(true);
              } finally {
                lock(false);
              }
            }}
          />
          {t("consent")}
        </label>
      )}
      {err && <p role="alert">{t("error")}</p>}
    </>
  );
}
export function Automation({
  id,
  marketing = false,
  connected = false,
}: {
  id: string;
  marketing?: boolean;
  connected?: boolean;
}) {
  const ui = useCustomerText();
  const t = useWaText(),
    { language } = useLanguage(),
    url = businessPath(id, "automation");
  const [data, setData] = useState<Data>(),
    [values, set] = useState<Settings>(),
    [msg, say] = useState(""),
    [busy, lock] = useState(false);
  useEffect(() => {
    let live = true;
    partnerGet<Data>(url)
      .then((d) => {
        if (live) {
          setData(d);
          set({
            ...(d.settings ?? { language, enabled: {}, templates: {}, inactive: 45 }),
            days: d.days ?? {},
          });
        }
      })
      .catch((e) => {
        if (live) say(e instanceof PartnerApiError && e.status === 403 ? "owner" : "error");
      });
    return () => {
      live = false;
    };
  }, [url, language]);
  if (!data || !values) return <p className="text-sm text-slate-500">{msg ? t(msg) : "…"}</p>;
  const s = values;
  function update(change: Partial<Settings>) {
    say("");
    set({ ...s, ...change });
  }
  async function save() {
    lock(true);
    try {
      await partnerPost(url, { ...s, syncDays: marketing });
      say("done");
    } catch {
      say("error");
    } finally {
      lock(false);
    }
  }
  const kinds = marketing
    ? ["return", "birthday", "inactive", "offer"]
    : ["created", "confirmed", "changed", "cancelled", "staff", "day", "soon", "service", "review"];
  return (
    <section className="col-span-full min-w-0 space-y-3 rounded-2xl border border-slate-200 bg-white p-3 text-sm text-slate-900 shadow-sm sm:p-5">
      <h3 className="flex items-center gap-2 text-base font-bold">
        <span className="grid size-10 place-items-center rounded-xl bg-brand-primary">
          <MessageCircle size={19} />
        </span>
        {t(marketing ? "automation" : "notice")}
      </h3>
      <p className="text-xs leading-5 text-slate-500">
        {!connected && t("connect")} {marketing && t("hint")}
      </p>
      {connected && (
        <button
          type="button"
          className="min-h-11 rounded-xl bg-slate-100 px-4 text-sm font-semibold"
          disabled={busy}
          onClick={async () => {
            if (!window.confirm(ui("wa.sendMine"))) return;
            lock(true);
            try {
              await partnerPost(businessPath(id, "integrations", "whatsapp") + "/test", {});
              say(ui("wa.accepted"));
            } catch {
              say(t("error"));
            } finally {
              lock(false);
            }
          }}
        >
          {ui("wa.sendMine")}
        </button>
      )}
      <AutomationHistory key={url} url={url} />
      {!!data.failed && (
        <p className="text-amber-800">
          {t("failed")} · {data.failed}
        </p>
      )}
      <fieldset disabled={busy} className="min-w-0 space-y-2">
        <label className="flex flex-wrap items-center gap-3 py-1 font-semibold">
          {t("lang")}
          <select className={input} value={s.language} onChange={(e) => update({ language: e.target.value })}>
            {["az", "ru", "tr", "en"].map((l) => (
              <option key={l} value={l}>
                {l.toUpperCase()}
              </option>
            ))}
          </select>
        </label>
        {kinds.map((k) => (
          <div key={k} className="relative rounded-2xl border border-slate-200 has-[[open]]:shadow-sm">
            <button
              type="button"
              role="switch"
              aria-label={t(k)}
              aria-checked={!!s.enabled[k]}
              onClick={() => update({ enabled: { ...s.enabled, [k]: !s.enabled[k] } })}
              className="absolute right-1 top-0 flex h-12 w-14 items-center justify-center"
            >
              <span
                className={"w-11 rounded-full p-1 " + (s.enabled[k] ? "bg-brand-primary" : "bg-slate-200")}
              >
                <span
                  className={
                    "block size-4 rounded-full transition-transform " +
                    (s.enabled[k] ? "translate-x-5 bg-slate-900" : "bg-white")
                  }
                />
              </span>
            </button>
            <details className="group">
              <summary className="mr-16 flex min-h-12 break-words cursor-pointer list-none items-center gap-2 p-3 font-semibold">
                <ChevronDown size={16} className="shrink-0 group-open:rotate-180" />
                {t(k)}
              </summary>
              <div className="space-y-4 border-t border-slate-100 p-3 sm:p-4">
                {k === "return" && (
                  <div className="max-w-2xl">
                    <p className="mb-2 text-xs font-semibold text-slate-600">{t("days")}</p>
                    <div className="divide-y divide-slate-100">
                      {data.services.map((v) => (
                        <label key={v.id} className="flex flex-wrap items-center gap-2 py-2">
                          <span className="min-w-0 flex-1 basis-36 wrap-anywhere font-medium">{v.name}</span>
                          <input
                            className={input + " w-full sm:w-40 sm:text-sm"}
                            type="number"
                            min={1}
                            max={365}
                            inputMode="numeric"
                            placeholder={t("none")}
                            value={s.days[v.id] ?? ""}
                            onChange={(e) => {
                              const days = { ...s.days };
                              if (e.target.value) days[v.id] = +e.target.value;
                              else delete days[v.id];
                              update({ days });
                            }}
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                )}
                {k === "inactive" && (
                  <label className="flex flex-wrap items-center justify-between gap-2">
                    {t("days")}
                    <input
                      type="number"
                      className={input + " w-24"}
                      min={1}
                      max={365}
                      value={s.inactive || ""}
                      onChange={(e) => update({ inactive: +e.target.value })}
                    />
                  </label>
                )}
                <div className="grid min-w-0 items-start gap-4 lg:grid-cols-2">
                  <div className="min-w-0 space-y-2">
                    <h4 className="font-semibold">{t("messageText")}</h4>{" "}
                    <textarea
                      aria-label={t(k)}
                      rows={5}
                      maxLength={800}
                      className={input + " w-full py-2"}
                      value={s.templates[k] ?? data.defaults[s.language]?.[k] ?? ""}
                      onChange={(e) => update({ templates: { ...s.templates, [k]: e.target.value } })}
                    />
                    <div className="flex flex-wrap gap-1">
                      {[
                        "{client_name}",
                        "{business_name}",
                        "{link}",
                        ...(!marketing || k === "return" ? ["{service_name}", "{date}", "{time}"] : []),
                      ].map((token) => (
                        <button
                          type="button"
                          key={token}
                          className="inline-flex min-h-10 items-center gap-1 rounded-xl bg-slate-100 px-2.5 text-xs font-semibold text-slate-700 hover:bg-lime-100"
                          onClick={() =>
                            update({
                              templates: {
                                ...s.templates,
                                [k]: (s.templates[k] ?? data.defaults[s.language]?.[k] ?? "") + " " + token,
                              },
                            })
                          }
                        >
                          <Plus size={13} />
                          {t(token)}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      className="inline-flex min-h-10 items-center gap-2 text-xs font-semibold text-slate-600 hover:text-slate-950"
                      onClick={() => {
                        const templates = { ...s.templates };
                        delete templates[k];
                        update({ templates });
                      }}
                    >
                      <RotateCcw size={14} />
                      {t("reset")}
                    </button>
                  </div>{" "}
                  <aside className="min-w-0 rounded-2xl bg-slate-50 p-3 sm:p-4">
                    <h4 className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                      <MessageCircle size={16} /> WhatsApp · {ui("online.preview")}
                    </h4>
                    <p className="mt-3 whitespace-pre-wrap wrap-anywhere rounded-2xl rounded-tl-sm bg-white p-3 text-sm leading-6 shadow-sm">
                      {(s.templates[k] ?? data.defaults[s.language]?.[k] ?? "")
                        .replaceAll("{client_name}", "Aysel")
                        .replaceAll("{business_name}", "Zeyvo Studio")
                        .replaceAll("{service_name}", data.services[0]?.name ?? "Manikür")
                        .replaceAll("{date}", "12.05")
                        .replaceAll("{time}", "14:00")
                        .replaceAll("{link}", "zeyvo.app/…")}
                    </p>
                  </aside>
                </div>
              </div>
            </details>
          </div>
        ))}
      </fieldset>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={busy || Boolean(marketing && s.enabled.return && !Object.keys(s.days).length)}
          className="min-h-11 w-full rounded-xl bg-brand-primary px-6 font-bold disabled:opacity-50 sm:w-auto"
          onClick={save}
        >
          {t("save")}
        </button>
        <span role="status">
          {msg ? t(msg) : marketing && s.enabled.return && !Object.keys(s.days).length ? t("days") : ""}
        </span>
      </div>
    </section>
  );
}
export type Stats = Record<string, number>;
export function Retention({ stats }: { stats: Stats }) {
  const t = useWaText();
  const { language } = useLanguage();
  return (
    <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
      <h3 className="font-bold">{t("title")}</h3>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
        {["sent", "delivered", "read", "booked", "paid", "revenue"].map((k) => (
          <div
            key={k}
            className={"min-w-0 rounded-xl p-3 " + (k === "revenue" ? "bg-brand-primary/40" : "bg-slate-50")}
          >
            <p className="text-xs text-slate-600">{t(k)}</p>
            <b className="break-words text-lg">
              {stats[k].toLocaleString(language)}
              {k === "revenue" ? " ₼" : ""}
            </b>
          </div>
        ))}
      </div>
      <p className="text-xs text-slate-500">{t("note")}</p>
    </section>
  );
}
