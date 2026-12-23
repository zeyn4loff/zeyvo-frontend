import { useCallback, useEffectEvent, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { stableId } from "../../marketplace/stableId";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router";
import { Check, ChevronRight, X } from "lucide-react";
import { useLanguage } from "@/features/locale/language";
import { partnerPath } from "../partnerPath";
import { partnerGet, partnerPost } from "../api/client";
import type { BusinessSection } from "../dashboard/BusinessSidebarNav";
import { businessNavigationLabel } from "../dashboard/businessNavigationLocale";
import { translateGuide, type Phrase } from "./copy";
import { moduleFor, resumeIndex, sectionFor, type Guide, type Settings, type Status } from "./model";
import Spotlight from "./Spotlight";
import "./assistant.css";
type Props = { user: string; business?: string; section: BusinessSection; menu: (v: boolean) => void };
type View = "welcome" | "help" | "done" | "tip" | null;
const mobileQuery = "(max-width: 767px)";
const taskGuide: Record<string, Guide> = {
  business: "business",
  branch: "branch",
  schedule: "branch",
  services: "services",
  staff: "staff",
  online: "online",
  published: "publish",
};
function Panel({
  children,
  close,
  label,
  animate,
}: {
  children: ReactNode;
  close: () => void;
  label: string;
  animate: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return createPortal(
    <dialog
      aria-label={label}
      className="zeyvi zv-card zv-panel"
      data-animate={animate}
      ref={ref}
      onCancel={close}
    >
      {children}
    </dialog>,
    document.body,
  );
}
export default function PartnerAssistant({ user, business, section, menu }: Props) {
  const { language } = useLanguage(),
    t = translateGuide(language),
    navigate = useNavigate();
  const [rawConfig, setConfig] = useState<Settings>();
  const [view, setView] = useState<View>(null);
  const [current, setCurrent] = useState<{ id: Guide; index: number }>();
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  const [mobile, setMobile] = useState(() => matchMedia(mobileQuery).matches);
  const initialized = useRef(false),
    pending = useRef(Promise.resolve()),
    serial = useRef(0);
  const endpoint = "assistant" + (business ? "?business=" + encodeURIComponent(business) : "");
  const scope = "zeyvi:" + user + ":" + (business ?? "start");
  const refresh = useCallback(async () => {
    const token = ++serial.current;
    try {
      await pending.current;
      const data = await partnerGet<Settings | { enabled: false }>(endpoint);
      if (token !== serial.current) return;
      if (!data.enabled) {
        setConfig(undefined);
        setCurrent(undefined);
        setView(null);
        return;
      }
      setConfig(data);
      setCurrent((prev) => (prev && data.tours[prev.id]?.steps[prev.index] ? prev : undefined));
    } catch {
      /* An unavailable guide must not block the dashboard. */
    }
  }, [endpoint]);
  useEffect(() => {
    const media = matchMedia(mobileQuery);
    function size() {
      setMobile(media.matches);
    }
    function active() {
      if (document.visibilityState === "visible") void refresh();
    }
    const initial = setTimeout(active, 0);
    const timer = setInterval(active, 120000);
    window.addEventListener("focus", active);
    window.addEventListener("zeyvi:refresh", active);
    document.addEventListener("visibilitychange", active);
    media.addEventListener("change", size);
    return () => {
      clearTimeout(initial);
      clearInterval(timer);
      window.removeEventListener("focus", active);
      window.removeEventListener("zeyvi:refresh", active);
      document.removeEventListener("visibilitychange", active);
      media.removeEventListener("change", size);
    };
  }, [refresh]);
  const config = useMemo(() => {
    if (!rawConfig) return;
    const entries = Object.entries(rawConfig.tours)
      .filter(([, v]) => !v.device || v.device === "all" || v.device === (mobile ? "mobile" : "desktop"))
      .sort((a, b) => b[1].priority - a[1].priority);
    return { ...rawConfig, tours: Object.fromEntries(entries) as Settings["tours"] };
  }, [rawConfig, mobile]);
  const allowed = config && (!mobile || config.mobile);
  const disabled = config?.progress.preferences?.state === "disabled";
  const local: Guide = section === "marketing" && config?.role === "staff" ? "reviews" : section;
  const list = Object.entries(config?.checks ?? {});
  const nextTask = list.find(([, ok]) => !ok)?.[0];
  function write(tour: string, state: Status, step = 0) {
    if (!config) return;
    const version = config.tours[tour as Guide]?.version ?? 1;
    serial.current++;
    setConfig((c) => c && { ...c, progress: { ...c.progress, [tour]: { state, step } } });
    pending.current = pending.current.then(async () => {
      try {
        const res = await partnerPost<{ enabled: boolean }>(endpoint, {
          tour,
          state,
          step,
          version,
          language,
          mobile,
        });
        if (!res.enabled) setConfig(undefined);
        setFailed(false);
      } catch {
        setFailed(true);
      }
    });
  }
  function start(id: Guide, index = 0) {
    const tour = config?.tours[id];
    if (!tour) return;
    const route = sectionFor(moduleFor(id), section);
    setView(null);
    if (route !== section) {
      sessionStorage.setItem(scope, JSON.stringify({ id, index, time: Date.now() }));
      navigate(partnerPath(route === "business" ? "" : "/" + route));
      return;
    }
    if (moduleFor(id) === "pos" && index === 0) menu(true);
    setCurrent({ id, index });
    write(id, "active", index);
  }
  const runInitial = useEffectEvent(() => {
    if (!config) return;
    if (document.querySelector("[role=dialog],dialog[open]")) return;
    initialized.current = true;
    const raw = sessionStorage.getItem(scope);
    if (raw) {
      sessionStorage.removeItem(scope);
      try {
        const item = JSON.parse(raw);
        if (Date.now() - item.time < 15000 && config.tours[item.id as Guide]?.steps[item.index]) {
          start(item.id, item.index);
          return;
        }
      } catch {
        /* Ignore expired navigation. */
      }
    }
    if (disabled || view || current) return;
    const welcome = config.progress.welcome;
    if (config.welcome && !welcome) {
      setView("welcome");
      write("welcome", "seen");
      return;
    }
    if (welcome?.state === "later") return;
    const autoId = (Object.keys(config.tours) as Guide[]).find(
      (key) => moduleFor(key) === local && config.tours[key]?.auto && !config.progress[key],
    );
    if (config.auto && autoId && (local !== "business" || !business)) {
      start(autoId);
      return;
    }
    if (
      config.tips &&
      nextTask &&
      config.tipsByTask[nextTask]?.enabled &&
      config.tours[taskGuide[nextTask]] &&
      business &&
      !sessionStorage.getItem(scope + ":tip")
    ) {
      sessionStorage.setItem(scope + ":tip", "1");
      setView("tip");
    }
  });
  useEffect(() => {
    if (!allowed || initialized.current) return;
    const timer = setTimeout(() => runInitial(), 550);
    return () => clearTimeout(timer);
  }, [allowed, config, scope, disabled, local, nextTask, business, current, view]);
  if (!allowed || !config) return null;
  const data = config;
  const page =
    business && data.checks.published && data.checks.branch && data.checks.online
      ? "https://zeyvo.app/salon/" + stableId("server:" + business)
      : null;
  const link = page && (
    <div className="zv-row">
      <a href={page} target="_blank" rel="noreferrer">
        {t("visit")} ↗
      </a>
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(page);
            setCopied(true);
          } catch {
            window.prompt(t("copy"), page);
          }
        }}
      >
        {copied ? "✓ " : ""}
        {t("copy")}
      </button>
    </div>
  );
  function title(key: Guide) {
    const name = data.tours[key]?.name?.[language];
    if (name) return name;
    const id = moduleFor(key);
    if (id === "pos") return "POS";
    if (id === "branch" || id === "reviews" || id === "publish" || id === "online") return t(id);
    return businessNavigationLabel(id, language);
  }
  function pose(id: string) {
    return data.poses[id] || "/assistant/" + id + ".webp";
  }
  function close() {
    if (view === "welcome") write("welcome", "later");
    setView(null);
  }
  function begin() {
    write("welcome", "completed");
    const id = data.role === "staff" ? "calendar" : nextTask ? taskGuide[nextTask] : "calendar";
    if (data.tours[id]) start(id);
    else setView("help");
  }
  function move(action: string) {
    if (!current) return;
    const { id, index } = current,
      tour = data.tours[id];
    if (!tour) return;
    if (action === "next" && index + 1 < tour.steps.length) {
      start(id, index + 1);
      return;
    }
    if (action === "previous" && index > 0) {
      start(id, index - 1);
      return;
    }
    if (action === "restart") {
      start(id);
      return;
    }
    write(id, action === "next" ? "completed" : action === "skip" ? "skipped" : "paused", index);
    if (moduleFor(id) === "pos") menu(false);
    setCurrent(undefined);
    if (action === "next" && document.querySelector("[role=dialog]")) {
      return;
    }
    if (action === "next") {
      setView("done");
      void refresh();
    }
  }
  const tour = current && data.tours[current.id],
    step = current && tour?.steps[current.index];
  const ids = (Object.keys(data.tours) as Guide[]).sort(
    (a, b) => Number(moduleFor(b) === local) - Number(moduleFor(a) === local),
  );
  return (
    <>
      {(data.launcher || section === "profile") && (
        <button
          type="button"
          className="zv-launch"
          aria-label={data.name + " · " + t("help")}
          title={t("help")}
          onClick={() => {
            initialized.current = true;
            if (current) move("pause");
            setView("help");
            void refresh();
          }}
        >
          <img alt="" src={pose("welcome")} />
        </button>
      )}
      {view && (
        <Panel animate={data.animation} close={close} label={data.name + " · " + t("help")}>
          <div className="zv-row">
            <strong>{data.name}</strong>
            <button type="button" className="zv-close" aria-label={t("close")} onClick={close}>
              <X size={18} />
            </button>
          </div>
          {failed && <p role="alert">{t("saveError")}</p>}
          {view === "welcome" && (
            <div className="zv-center">
              <img alt="" src={pose("welcome")} />
              <h2>{t("welcome")}</h2>
              <p>{t(data.role === "staff" ? "team" : data.individual ? "solo" : "intro")}</p>
              <button className="zv-primary" onClick={begin}>
                {t("start")} →
              </button>
              <button onClick={close}>{t("later")}</button>
              <button
                onClick={() => {
                  write("welcome", "skipped");
                  write("preferences", "disabled");
                  setView(null);
                }}
              >
                {t("dismiss")}
              </button>
            </div>
          )}
          {(view === "done" || view === "tip") && (
            <div className="zv-center">
              <img alt="" src={pose(view === "tip" ? "idea" : "success")} />
              <h2>{t(view === "done" ? "done" : "ready")}</h2>
              {view === "tip" && nextTask && data.tipsByTask[nextTask]?.[language] && (
                <p>{data.tipsByTask[nextTask][language]}</p>
              )}
              {nextTask && data.tours[taskGuide[nextTask]] && (
                <button className="zv-primary" onClick={() => start(taskGuide[nextTask])}>
                  {t(nextTask as Phrase)} →
                </button>
              )}
              {link}
              <button onClick={() => setView("help")}>{t("guides")}</button>
            </div>
          )}
          {view === "help" && (
            <>
              {data.checklist && list.length > 0 && nextTask && (
                <details open className="zv-check">
                  <summary>
                    {t("setup")} · {list.filter(([, ok]) => ok).length}/{list.length}
                  </summary>
                  {list.map(([key, done]) => (
                    <button
                      key={key}
                      disabled={done || !data.tours[taskGuide[key]]}
                      onClick={() => start(taskGuide[key])}
                    >
                      {done ? <Check size={15} /> : <ChevronRight size={15} />}
                      {t(key as Phrase)}
                    </button>
                  ))}
                </details>
              )}
              {link}
              <h2>{t("guides")}</h2>
              {ids.map((id) => {
                const item = data.tours[id]!,
                  p = data.progress[id],
                  resume = p && ["active", "paused"].includes(p.state);
                return (
                  <button
                    className="zv-item"
                    key={id}
                    onClick={() => start(id, resume ? resumeIndex(item.steps, p.step) : 0)}
                  >
                    {title(id)}
                    <small>{p ? t(resume ? "resume" : "repeat") : "→"}</small>
                  </button>
                );
              })}
              <button
                className="zv-item"
                onClick={() => write("preferences", disabled ? "enabled" : "disabled")}
              >
                {t(disabled ? "on" : "off")}
              </button>
              {data.phone && (
                <a className="zv-item" href={"https://wa.me/" + data.phone} target="_blank" rel="noreferrer">
                  {t("support")} · WhatsApp ↗
                </a>
              )}
            </>
          )}
        </Panel>
      )}
      {current && tour && step && (
        <Spotlight
          key={current.id + current.index}
          id={moduleFor(current.id)}
          business={business}
          index={current.index}
          total={tour.steps.length}
          text={step[language]}
          title={title(current.id)}
          step={step}
          src={pose(step.pose)}
          t={t}
          onMove={move}
        />
      )}
      {failed &&
        !view &&
        createPortal(
          <div role="alert" className="zv-error">
            {t("saveError")} <button onClick={() => setFailed(false)}>×</button>
          </div>,
          document.body,
        )}
    </>
  );
}
