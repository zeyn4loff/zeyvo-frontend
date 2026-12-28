import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router";
import { Check, Copy, ExternalLink, Pencil, QrCode, Share2, ChevronRight, Globe } from "lucide-react";
import { useCustomerText } from "@/features/locale/customerText";
import { businessPath, partnerGet, partnerPost } from "../api/client";
import { partnerPath } from "../partnerPath";
import { useActiveBusinessContext } from "../directory/activeContext";
import type { BusinessSession } from "../auth/businessSession";
import type { CatalogBusiness } from "@/features/marketplace/publicCatalog";
import { ProfileBody } from "@/pages/online/PublicProfile";
import BusinessFormDialog from "../components/BusinessFormDialog";

type Item = {
  id: string;
  slug: string;
  kind: string;
  url: string;
  targetId?: string;
  branchVisibility?: string;
  branchPaused?: boolean;
  blocked: boolean;
  converted: number;
  views: number;
  name: string;
};
type Info = {
  name: string;
  linkOnly: boolean;
  review: boolean;
  days: number;
  reason?: string;
  pending: boolean;
  conversions: Record<string, number>;
  visibility: string;
  paused: boolean;
  links: Item[];
  sources: Record<string, number>;
  ready: Record<string, boolean>;
};
const panel = "min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5";
const btn =
  "inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl bg-slate-100 px-3 text-sm font-semibold disabled:opacity-50 hover:brightness-95";
const lime = btn + " !bg-brand-primary text-slate-950";
const field = "min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 text-base sm:text-sm";
const tabs = ["overview", "profile", "links", "qr", "stats", "settings"];
export default function OnlineProfile({ session }: { session: BusinessSession }) {
  const id = useActiveBusinessContext(session)?.businessId;
  return id ? <Workspace key={id} id={id} /> : null;
}
function Workspace({ id }: { id: string }) {
  const text = useCustomerText(),
    t = (k: string) => text("online." + k);
  const [params, setParams] = useSearchParams();
  const tab = tabs.find((k) => params.get("tab") === k) || "overview";
  const [info, setInfo] = useState<Info>(),
    [editing, setEditing] = useState<Item>(),
    [slug, setSlug] = useState(""),
    [check, setCheck] = useState(""),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(""),
    [error, setError] = useState(""),
    [days, setDays] = useState(30),
    [preview, setPreview] = useState<CatalogBusiness>(),
    [rows, setRows] = useState<string[]>([]),
    [source, setSource] = useState("direct");
  const [revision, refresh] = useState(0);
  useEffect(() => {
    const update = () => {
      if (document.visibilityState === "visible") refresh((v) => v + 1);
    };
    const onEvent = (e: Event) => {
      if ((e as CustomEvent).detail === id) update();
    };
    window.addEventListener("zeyvo:profile", onEvent);
    document.addEventListener("visibilitychange", update);
    const timer = info?.pending ? window.setInterval(update, 30000) : undefined;
    return () => {
      window.removeEventListener("zeyvo:profile", onEvent);
      document.removeEventListener("visibilitychange", update);
      clearInterval(timer);
    };
  }, [id, info?.pending]);
  const api = businessPath(id, "online-profile") + "?days=" + days;
  const go = (tab: string, item?: Item) => {
    setNotice("");
    setError("");
    setRows([]);
    setParams(item ? { tab, id: item.id } : { tab });
  };
  const chosen =
    info?.links.find((l) => l.id === params.get("id")) || info?.links.find((l) => l.kind === "business");
  const fail = (e: unknown) => setError(e instanceof Error ? e.message : text("online.error"));
  useEffect(() => {
    let alive = true;
    partnerGet<Info>(api)
      .then((r) => {
        if (alive) setInfo(r);
      })
      .catch((e) => {
        if (alive) setError(String(e));
      });
    return () => {
      alive = false;
    };
  }, [api, revision]);
  useEffect(() => {
    if (!editing || !slug) return;
    let live = true;
    const timer = setTimeout(
      () =>
        partnerPost<{ available: boolean }>(api, { action: "check", id: editing.id, slug })
          .then((r) => {
            if (live) setCheck(r.available ? "available" : "taken");
          })
          .catch(() => {
            if (live) setCheck("taken");
          }),
      350,
    );
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [editing, slug, api]);
  useEffect(() => {
    if (
      tab !== "qr" ||
      !chosen ||
      chosen.blocked ||
      ["draft", "suspended"].includes(chosen.branchVisibility || "") ||
      !["published", "link"].includes(info?.visibility || "")
    )
      return;
    let live = true;
    partnerPost<{ rows: string[] }>(api, { action: "qr", id: chosen.id })
      .then((r) => {
        if (live) setRows(r.rows);
      })
      .catch((e) => {
        if (live) setError(String(e));
      });
    return () => {
      live = false;
    };
  }, [tab, chosen, api, info?.visibility]);
  async function save(body: Record<string, unknown>) {
    setBusy(true);
    setNotice("");
    setError("");
    try {
      const next = await partnerPost<Info>(api, body);
      setInfo(next);
      setEditing(undefined);
      setNotice(t("saved"));
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }
  const [previewId, setPreviewId] = useState<string>();
  async function showPreview(targetId?: string) {
    try {
      const r = await partnerPost<{ business: CatalogBusiness | null }>(api, { action: "preview" });
      if (r.business) {
        setPreviewId(targetId);
        setPreview(r.business);
      } else setError(t("missing"));
    } catch (e) {
      fail(e);
    }
  }
  async function copy(url: string, share = false) {
    try {
      if (share && navigator.share) await navigator.share({ url });
      else {
        await navigator.clipboard.writeText(url);
        setNotice(t("copied"));
        setError("");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") window.prompt(t("copy"), url);
    }
  }
  if (!info)
    return error ? (
      <p role="alert">{error}</p>
    ) : (
      <div aria-busy="true" className="grid gap-4 p-4 motion-safe:animate-pulse">
        {[1, 2, 3].map((n) => (
          <div key={n} className="h-32 rounded-2xl bg-slate-100" />
        ))}
      </div>
    );
  const root = info.links.find((l) => l.kind === "business")!;
  const views = info.links.reduce((n, l) => n + Number(l.views), 0),
    converted = info.links.reduce((n, l) => n + Number(l.converted), 0);
  const live = ["published", "link"].includes(info.visibility) && !root.blocked;
  const ready = info.ready.branch && info.ready.services;
  const total = Object.values(info.ready).filter(Boolean).length;
  function available(l: Item) {
    return live && !l.blocked && !["draft", "suspended"].includes(l.branchVisibility || "");
  }
  function card(l: Item) {
    const url = l.url + (source === "direct" ? "" : "?src=" + source);
    return (
      <div className={panel + " space-y-3"} key={l.id}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-primary">
              <Globe size={21} />
            </span>
            <div className="min-w-0">
              <small className="text-slate-500">{t(l.kind)}</small>
              <h2 className="break-words font-bold">{l.name}</h2>
            </div>
          </div>
          <span
            className={
              "rounded-full px-3 py-1 text-xs font-semibold " +
              (available(l) ? "bg-emerald-50 text-emerald-700" : "bg-slate-100")
            }
          >
            {t(
              l.blocked
                ? "inactive"
                : !live
                  ? info!.visibility
                  : l.branchVisibility === "published"
                    ? info!.visibility
                    : l.branchVisibility || info!.visibility,
            )}
          </span>
        </div>
        {l.kind === "branch" && l.branchVisibility && !l.blocked && l.branchVisibility !== "suspended" && (
          <form
            key={l.branchVisibility + String(l.branchPaused)}
            className="grid min-w-0 gap-3 rounded-xl bg-slate-50 p-3"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              save({
                action: "branch",
                id: l.id,
                visibility: f.get("visibility"),
                paused: !f.has("booking"),
              });
            }}
          >
            <label className="grid min-w-0 gap-1 text-sm font-semibold">
              {t("branch")} · {l.name}
              <select className={field} name="visibility" defaultValue={l.branchVisibility}>
                {["draft", "link", "published"].map((k) => (
                  <option key={k} value={k}>
                    {t(k)}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                className="size-5 accent-black"
                type="checkbox"
                name="booking"
                defaultChecked={!l.branchPaused}
              />
              {t("booking")}
            </label>
            <button type="button" className={btn} onClick={() => showPreview(l.targetId)}>
              {t("preview")}
            </button>
            <button className={lime} disabled={busy || info!.visibility === "suspended"}>
              {t("save")}
            </button>
          </form>
        )}
        <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 pl-3">
          <span className="min-w-0 flex-1 break-all text-sm font-medium">{url.replace("https://", "")}</span>
          <button
            aria-label={t("edit")}
            className={btn}
            onClick={() => {
              setEditing(l);
              setSlug(l.slug);
              setCheck("");
              setError("");
            }}
          >
            <Pencil size={16} />
          </button>
        </div>
        {available(l) ? (
          <div className="flex flex-wrap gap-2">
            <button className={lime + " max-sm:w-full"} onClick={() => copy(url)}>
              <Copy size={16} />
              {t("copy")}
            </button>
            <button className={btn + " flex-1 sm:flex-none"} onClick={() => copy(url, true)}>
              <Share2 size={16} />
              {t("share")}
            </button>
            <button aria-label={t("qr")} className={btn} onClick={() => go("qr", l)}>
              <QrCode size={18} />
            </button>
            <a className={btn} aria-label={t("open")} href={l.url} target="_blank" rel="noreferrer">
              <ExternalLink size={17} />
            </a>
          </div>
        ) : (
          !l.blocked &&
          info!.visibility === "draft" && (
            <button className={lime} onClick={() => go("settings")}>
              {t("publish")}
            </button>
          )
        )}
      </div>
    );
  }
  const checklist = (
    <section className={panel}>
      <h2 className="font-bold">
        {t("ready")} · {total}/{Object.keys(info.ready).length}
      </h2>
      <div className="my-4 h-2 rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-brand-primary"
          style={{ width: (total * 100) / Object.keys(info.ready).length + "%" }}
        />
      </div>
      {Object.entries(info.ready).map(([k, done]) => (
        <Link
          key={k}
          className="flex min-h-12 items-center gap-2 border-b border-slate-100 text-sm last:border-0"
          to={partnerPath(k === "services" ? "/services" : k === "staff" ? "/staff" : "")}
        >
          <span
            className={
              "grid size-6 place-items-center rounded-full " +
              (done ? "bg-brand-primary" : "border border-slate-300")
            }
          >
            {done && <Check size={14} />}
          </span>
          {t(k)}
          <ChevronRight size={16} className="ml-auto" />
        </Link>
      ))}
      <button className={btn + " mt-4 w-full"} onClick={() => showPreview()}>
        {t("preview")}
      </button>
    </section>
  );
  return (
    <main className="mx-auto max-w-6xl space-y-4 p-3 text-slate-900 sm:p-6">
      <select
        data-guide="online-profile.sections"
        className={field + " lg:hidden"}
        aria-label={t("profile")}
        value={tab}
        onChange={(e) => go(e.target.value)}
      >
        {tabs.map((k) => (
          <option key={k} value={k}>
            {t(k)}
          </option>
        ))}
      </select>
      <nav data-guide="online-profile.sections" className="hidden flex-wrap gap-2 lg:flex">
        {tabs.map((k) => (
          <button className={k === tab ? lime : btn} key={k} onClick={() => go(k)}>
            {t(k)}
          </button>
        ))}
      </nav>
      {(info.pending || info.reason || (info.review && !live && tab === "settings")) && (
        <div role="status" className="rounded-2xl border border-lime-200 bg-lime-50 p-4 text-sm break-words">
          <b>{t(info.pending ? "pending" : info.reason ? "rejected" : "review")}</b> {info.reason}
        </div>
      )}
      {error && !editing && (
        <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}
      {notice && (
        <div
          role="status"
          className="sticky top-2 z-10 flex items-center gap-2 rounded-xl bg-lime-50 p-3 text-sm"
        >
          <Check size={16} />
          {notice}
        </div>
      )}
      {tab === "overview" && (
        <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
          <div className="min-w-0 space-y-3">
            {card(root)}
            <p className="px-2 text-sm text-slate-500">
              {live ? t("hint") : ready ? t("ready") : t("missing")}
            </p>
          </div>
          {checklist}
        </div>
      )}
      {tab === "profile" && checklist}
      {tab === "links" && (
        <>
          <label className="block max-w-sm text-sm font-bold">
            {t("source")}
            <select className={field + " mt-1"} value={source} onChange={(e) => setSource(e.target.value)}>
              {["direct", "instagram", "whatsapp", "facebook"].map((k) => (
                <option key={k} value={k}>
                  {k === "direct" ? t(k) : k}
                </option>
              ))}
            </select>
          </label>
          <div className="grid gap-4 xl:grid-cols-2">
            {[...info.links]
              .sort(
                (a, b) =>
                  Number(b.targetId === params.get("branch")) - Number(a.targetId === params.get("branch")),
              )
              .map(card)}
          </div>
        </>
      )}
      {tab === "settings" && (
        <form
          className={panel + " max-w-2xl space-y-4"}
          key={info.visibility + info.paused}
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            save({ action: "save", visibility: f.get("visibility"), paused: !f.has("booking") });
          }}
        >
          {["draft", "link", "published"].map((k) => (
            <label
              key={k}
              className="flex min-h-14 items-center gap-3 rounded-xl border border-slate-200 p-3 text-sm font-semibold has-checked:border-lime-400 has-checked:bg-lime-50"
            >
              <input
                type="radio"
                required
                name="visibility"
                value={k}
                className="size-4 shrink-0 accent-black"
                defaultChecked={
                  (info.pending ? (info.linkOnly ? "link" : "published") : info.visibility) === k
                }
              />
              <span>
                {t(k)}
                {k === "link" && <small className="block font-normal">{t("private")}</small>}
              </span>
            </label>
          ))}
          <label className="flex min-h-11 items-center gap-3 font-semibold">
            <input
              type="checkbox"
              className="size-5 accent-black"
              name="booking"
              defaultChecked={!info.paused}
            />
            {t("booking")}
          </label>
          {!ready && <p>{t("missing")}</p>}
          <button disabled={busy || info.visibility === "suspended"} className={lime + " w-full"}>
            {t("save")}
          </button>
        </form>
      )}
      {tab === "stats" && (
        <section className={panel + " space-y-3"}>
          <select
            aria-label={t("stats")}
            className={field + " max-w-xs"}
            value={days}
            onChange={(e) => setDays(+e.target.value)}
          >
            {[1, 7, 30, 90].map((d) => (
              <option key={d} value={d}>
                {d} {t("days")}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {[
              [t("views"), views],
              [t("converted"), converted],
              [t("ratio"), views ? ((100 * converted) / views).toFixed(1) + "%" : "—"],
            ].map(([label, val], i) => (
              <div
                key={label}
                className={
                  i === 2
                    ? "col-span-2 rounded-xl bg-brand-primary p-3 sm:col-span-1"
                    : "rounded-xl bg-slate-50 p-3"
                }
              >
                <p className="text-xs font-medium">{label}</p>
                <b className="text-xl">{val}</b>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-500">{t("metric")}</p>
          {info.links.map((l) => (
            <p key={l.id} className="flex justify-between gap-3 border-b border-slate-100 py-2 text-sm">
              <span className="break-all">{l.name}</span>
              <b className="whitespace-nowrap">
                {l.views} → {l.converted}
              </b>
            </p>
          ))}
          <h2 className="font-bold">{t("source")}</h2>
          {Object.entries(info.sources).map(([s, n]) => (
            <p className="flex justify-between" key={s}>
              {["direct", "qr", "catalog"].includes(s) ? t(s) : s}
              <b>
                {n} → {info.conversions[s] || 0}
              </b>
            </p>
          ))}
        </section>
      )}
      {tab === "qr" && chosen && (
        <section className={panel + " mx-auto max-w-md space-y-4 text-center"}>
          <select
            className={field}
            aria-label={t("qr")}
            value={chosen.id}
            onChange={(e) =>
              go(
                "qr",
                info.links.find((l) => l.id === e.target.value),
              )
            }
          >
            {info.links.map((l) => (
              <option value={l.id} key={l.id}>
                {l.name}
              </option>
            ))}
          </select>
          {available(chosen) ? (
            rows.length ? (
              <Qr rows={rows} item={chosen} scan={t("scan")} print={t("print")} />
            ) : (
              "…"
            )
          ) : (
            t("inactive")
          )}
        </section>
      )}
      {editing && (
        <BusinessFormDialog title={t("edit")} onClose={() => setEditing(undefined)}>
          <div className="space-y-3">
            <p className="break-all text-sm">{editing.url.slice(0, -editing.slug.length)}</p>
            <input
              autoFocus
              aria-label={t("edit")}
              className={field}
              maxLength={40}
              value={slug}
              onChange={(e) => {
                setSlug(e.target.value.toLowerCase());
                setCheck("");
              }}
            />
            <p className="text-sm text-slate-500">{t("rules").replace("30", String(info.days))}</p>
            {check && <p className={check === "available" ? "text-green-700" : "text-red-600"}>{t(check)}</p>}
            {error && <p role="alert">{error}</p>}
            <button
              className={lime + " w-full"}
              disabled={busy || slug === editing.slug || check !== "available"}
              onClick={() => save({ action: "rename", id: editing.id, slug })}
            >
              {t("save")}
            </button>
          </div>
        </BusinessFormDialog>
      )}
      {preview && (
        <BusinessFormDialog size="extraWide" title={t("preview")} onClose={() => setPreview(undefined)}>
          <ProfileBody
            business={preview}
            kind={previewId ? "branch" : "business"}
            target={previewId || preview.id}
          />
        </BusinessFormDialog>
      )}
    </main>
  );
}
function Qr({ rows, item, scan, print }: { rows: string[]; item: Item; scan: string; print: string }) {
  const size = rows.length + 8;
  const path = rows
    .map((r, y) =>
      Array.from(r, (v, x) => (v === "1" ? "M" + (x + 4) + " " + (y + 4) + "h1v1h-1z" : "")).join(""),
    )
    .join("");
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' +
    size +
    " " +
    size +
    '" width="1024" height="1024" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path d="' +
    path +
    '"/></svg>';
  const src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  function png() {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1024;
      canvas.getContext("2d")?.drawImage(img, 0, 0);
      const a = document.createElement("a");
      a.download = item.slug + ".png";
      a.href = canvas.toDataURL();
      a.click();
    };
    img.src = src;
  }
  function paper() {
    const w = window.open("", "_blank");
    if (!w) return;
    w.opener = null;
    w.document.body.style.cssText = "text-align:center;font:20px sans-serif;padding:10% 0";
    const h = w.document.createElement("h2");
    h.textContent = item.name;
    const image = w.document.createElement("img");
    image.style.width = "75%";
    image.onload = () => w.print();
    w.document.body.append(h, scan, image, w.document.createElement("br"), item.url);
    image.src = src;
  }
  return (
    <>
      <h2 className="text-xl font-bold">{item.name}</h2>
      <p>{scan}</p>
      <img className="mx-auto w-64 max-w-full" alt={item.name} src={src} />
      <div className="flex flex-wrap justify-center gap-2">
        <button onClick={png} className={btn}>
          PNG
        </button>
        <a className={btn} download={item.slug + ".svg"} href={src}>
          SVG
        </a>
        <button className={lime} onClick={paper}>
          {print}
        </button>
      </div>
    </>
  );
}
