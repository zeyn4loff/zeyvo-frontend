import { useEffect, useState, useRef, useEffectEvent } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { findTarget, type Guide, type Step } from "./model";
import type { translateGuide } from "./copy";
type Props = {
  id: Guide;
  step: Step;
  business?: string;
  index: number;
  total: number;
  text: string;
  title: string;
  src: string;
  t: ReturnType<typeof translateGuide>;
  onMove: (event: "next" | "previous" | "pause" | "skip" | "restart") => void;
};
export default function Spotlight({ id, step, business, index, total, text, title, src, t, onMove }: Props) {
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const [missing, setMissing] = useState(false);
  const [valid, setValid] = useState(false);
  const [attempt, retry] = useState(0);
  const box = useRef<HTMLDivElement>(null),
    ring = useRef<HTMLDivElement>(null);
  const advance = useEffectEvent(() => onMove("next"));
  const pause = useEffectEvent(() => onMove("pause"));
  useEffect(() => {
    let last: HTMLElement | null = null,
      timeout = 0;
    function check() {
      const el = findTarget(id, step, business);
      const current = el?.getClientRects().length ? el : null;
      if (
        current &&
        current.closest("[role=dialog]") &&
        step.target === "schedule" &&
        current.getAttribute("aria-current") === "page" &&
        current !== last
      ) {
        last = current;
        advance();
        return;
      }
      if (current === last) return;
      if (
        last &&
        !current &&
        !document.querySelector("[role=dialog]") &&
        (last.closest("[role=dialog]") || step.action === "saved" || step.target === "form")
      ) {
        pause();
        return;
      }
      last = current;
      setTarget(current);
      if (current) {
        setMissing(false);
        window.clearTimeout(timeout);
        current.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
      } else timeout = window.setTimeout(() => setMissing(true), 1600);
    }
    timeout = window.setTimeout(() => setMissing(true), 1800);
    check();
    const observer = new MutationObserver(check);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["hidden", "aria-expanded"],
    });
    return () => {
      observer.disconnect();
      window.clearTimeout(timeout);
    };
  }, [step, id, business, attempt]);
  useEffect(() => {
    if (!target) return;
    function click() {
      advance();
    }
    function input() {
      setValid(target instanceof HTMLInputElement && target.value.trim().length > 0 && target.validity.valid);
    }
    if (step.action === "click") target.addEventListener("click", click);
    if (step.action === "field") {
      input();
      target.addEventListener("input", input);
    }
    if (step.action === "saved") window.addEventListener("zeyvi:service-saved", click);
    let raf = 0;
    function layout() {
      const el = box.current,
        r = ring.current;
      if (!target || !el || !r) return;
      const b = target.getBoundingClientRect(),
        v = window.visualViewport;
      const h = v?.height ?? innerHeight,
        top = v?.offsetTop ?? 0,
        w = innerWidth;
      const width = el.offsetWidth,
        height = el.offsetHeight;
      const right = b.right + 20 + width < w,
        left = b.left - width - 20 > 0;
      const side = w >= 768 && step.placement === "auto" && (right || left);
      let y = side
        ? b.top + (b.height - height) / 2
        : step.placement === "top" || (step.placement === "auto" && b.bottom + height + 24 > h + top)
          ? b.top - height - 18
          : b.bottom + 18;
      if (w < 768) y = b.top + b.height / 2 < top + h / 2 ? top + h - height - 10 : top + 10;
      const x = side ? (right ? b.right + 18 : b.left - width - 18) : (b.left + b.right - width) / 2;
      el.style.left = Math.max(10, Math.min(w - width - 10, x)) + "px";
      el.style.top = Math.max(top + 8, Math.min(top + h - height - 8, y)) + "px";
      Object.assign(r.style, {
        left: b.left - 4 + "px",
        top: b.top - 4 + "px",
        width: b.width + 8 + "px",
        height: b.height + 8 + "px",
      });
    }
    function update() {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(layout);
    }
    const observer = new ResizeObserver(update);
    observer.observe(target);
    if (box.current) observer.observe(box.current);
    layout();
    const timer = setTimeout(layout, 350);
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    window.visualViewport?.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      target.removeEventListener("click", click);
      target.removeEventListener("input", input);
      window.removeEventListener("zeyvi:service-saved", click);
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
      window.visualViewport?.removeEventListener("resize", update);
    };
  }, [target, step]);
  useEffect(() => {
    function esc(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.stopPropagation();
        pause();
      }
    }
    document.addEventListener("keydown", esc, true);
    return () => document.removeEventListener("keydown", esc, true);
  }, []);
  if (!target && !missing) return null;
  const modal = target?.closest('[role="dialog"]') ?? document.querySelector('[role="dialog"]');
  const container =
    modal && "showPopover" in HTMLElement.prototype ? modal : (modal?.parentElement ?? document.body);
  return createPortal(
    <div
      className="zeyvi zv-float"
      popover={modal === container ? "manual" : undefined}
      ref={(el) => {
        if (el && el.hasAttribute("popover") && !el.matches(":popover-open")) el.showPopover();
      }}
      onClick={(e) => e.stopPropagation()}
    >
      {target && <div ref={ring} className="zv-ring" />}
      <div className="zv-card zv-step" role="region" aria-live="polite" aria-label={title} ref={box}>
        <div className="zv-row">
          <strong>{title}</strong>
          <small>
            {index + 1} / {total}
          </small>
          <button className="zv-close" onClick={() => onMove("pause")} aria-label={t("close")}>
            <X size={17} />
          </button>
        </div>
        <div className="zv-row">
          <img alt="" width="64" src={src} />
          <p>{missing ? t("missing") : text}</p>
        </div>
        <div className="zv-row">
          {step.skip && <button onClick={() => onMove("skip")}>{t("skip")}</button>}
          {index > 0 &&
            step.target !== "schedule" &&
            step.target !== "form" &&
            step.target !== "options" &&
            step.target !== "name" && <button onClick={() => onMove("previous")}>{t("back")}</button>}
          {missing ? (
            <button
              className="zv-primary"
              onClick={() => {
                setMissing(false);
                retry((x) => x + 1);
              }}
            >
              {t("retry")}
            </button>
          ) : step.action === "click" || step.action === "saved" ? (
            <small>{t(step.action)}</small>
          ) : (
            <button
              className="zv-primary"
              disabled={step.action === "field" && !valid}
              onClick={() => onMove("next")}
            >
              {t(index + 1 === total ? "end" : "next")}
            </button>
          )}
        </div>
      </div>
    </div>,
    container,
  );
}
