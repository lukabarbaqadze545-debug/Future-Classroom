"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Compass, Pause, Play, X } from "lucide-react";
import Link from "next/link";

/** Native CSS animations keep running without a JS frame loop.
 * Only the motion preference is saved. Reduced motion overrides it in CSS.
 */
export function Scene({ children, pause, play }: { children?: ReactNode; pause: string; play: string }) {
  const root = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const scene = root.current!;
    const page = scene.closest(".academy")!;
    const restore = requestAnimationFrame(() => {
      try {
        if (localStorage.getItem("fc-motion") === "off") setPaused(true);
      } catch {
        /* Storage can be disabled. */
      }
    });
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) entry.target.classList.toggle("ac-offscreen", !entry.isIntersecting);
    });
    const elements = page.querySelectorAll(".ac-stage,.ac-choices,.ac-header,.ac-footer,.ac-split");
    elements.forEach((node) => observer.observe(node));
    function visibility() {
      page.classList.toggle("ac-hidden", document.hidden);
    }
    visibility();
    document.addEventListener("visibilitychange", visibility);
    return () => {
      cancelAnimationFrame(restore);
      document.removeEventListener("visibilitychange", visibility);
      observer.disconnect();
    };
  }, []);
  function toggle() {
    setPaused(!paused);
    try {
      localStorage.setItem("fc-motion", paused ? "on" : "off");
    } catch {
      /* Per-page pause still works. */
    }
  }
  return (
    <div
      ref={root}
      className={children ? "ac-scene" : "ac-control-only"}
      onPointerMove={(e) => {
        if (!children || paused || e.pointerType !== "mouse" || matchMedia("(prefers-reduced-motion: reduce)").matches)
          return;
        const el = e.currentTarget,
          box = el.getBoundingClientRect();
        el.style.setProperty("--rx", ((e.clientY - box.top) / box.height - 0.5) * -14 + "deg");
        el.style.setProperty("--ry", ((e.clientX - box.left) / box.width - 0.5) * 19 + "deg");
      }}
      onPointerLeave={(e) => {
        e.currentTarget.style.removeProperty("--rx");
        e.currentTarget.style.removeProperty("--ry");
      }}
    >
      {children}
      <button
        type="button"
        aria-label={paused ? play : pause}
        title={paused ? play : pause}
        data-paused={paused}
        className="ac-motion"
        onClick={toggle}
      >
        {paused ? <Play size={15} /> : <Pause size={15} />}
      </button>
    </div>
  );
}
type Step = { title: string; key: string; options: string[][] };
export function Finder({ label, close, back, steps }: { label: string; close: string; back: string; steps: Step[] }) {
  const modal = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [values, setValues] = useState<string[]>([]);
  const i = values.length,
    step = steps[i];
  function moveTo(next: string[]) {
    setValues(next);
    requestAnimationFrame(() => heading.current?.focus());
  }
  return (
    <>
      <button
        type="button"
        className="ac-secondary"
        aria-haspopup="dialog"
        onClick={() => {
          moveTo([]);
          modal.current?.showModal();
        }}
      >
        <Compass size={19} />
        {label}
      </button>
      <dialog
        className="ac-finder"
        aria-labelledby="finder-question"
        ref={modal}
        onClick={(e) => {
          if (e.target === e.currentTarget) modal.current?.close();
        }}
      >
        <div>
          <div className="ac-between">
            <span className="ac-kicker">
              {label} · {i + 1} / {steps.length}
            </span>
            <button type="button" aria-label={close} onClick={() => modal.current?.close()}>
              <X size={21} />
            </button>
          </div>
          <progress value={i + 1} max={steps.length} />
          <h2 id="finder-question" ref={heading} tabIndex={-1}>
            {step.title}
          </h2>
          {step.options.map(([id, text]) => {
            const params = new URLSearchParams();
            [...values, id].forEach((value, index) => {
              if (value) params.set(steps[index].key, value);
            });
            const row = (
              <>
                {text}
                <ArrowRight size={18} />
              </>
            );
            return i === steps.length - 1 ? (
              <Link
                prefetch={false}
                className="ac-answer"
                href={"/academy/catalog?" + params}
                key={id}
                onClick={() => modal.current?.close()}
              >
                {row}
              </Link>
            ) : (
              <button type="button" className="ac-answer" key={id} onClick={() => moveTo([...values, id])}>
                {row}
              </button>
            );
          })}
          {i > 0 && (
            <button type="button" className="ac-text" onClick={() => moveTo(values.slice(0, -1))}>
              <ArrowLeft size={16} />
              {back}
            </button>
          )}
        </div>
      </dialog>
    </>
  );
}

export function Popover({ label, children, icon }: { label: string; children: ReactNode; icon: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const el = ref.current!;
    function close(e: Event) {
      if (!el.contains(e.target as Node)) el.open = false;
    }
    document.addEventListener("pointerdown", close);
    document.addEventListener("focusin", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("focusin", close);
    };
  }, []);
  return (
    <details
      ref={ref}
      className="ac-pop"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.currentTarget.open = false;
          e.currentTarget.querySelector("summary")?.focus();
        }
      }}
    >
      <summary aria-label={label}>{icon}</summary>
      <div
        onClick={(e) => {
          if ((e.target as Element).closest("a")) ref.current!.open = false;
        }}
      >
        {children}
      </div>
    </details>
  );
}
