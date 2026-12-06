import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode, type Ref } from "react";
import { useTranslation } from "react-i18next";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { GameMusicToggle, useMusicScene } from "@/components/game/GameMusic";
import { BrennPortrait } from "@/components/game/BrennPortrait";

export const hallPrimaryButtonClass = "w-full rounded-xl bg-amber-700 px-4 py-3 font-semibold text-stone-950 enabled:hover:bg-amber-600 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400";
export const hallChoiceSurfaceClass = "rounded-xl border border-stone-700 bg-stone-900 font-semibold text-amber-100 hover:border-amber-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 aria-pressed:border-amber-500 aria-pressed:bg-stone-800";
export const hallChoiceButtonClass = `w-full px-4 py-3 text-left ${hallChoiceSurfaceClass}`;

export function HallScene({ children, ref, compact = false }: {
  children: ReactNode;
  ref?: Ref<HTMLElement>;
  compact?: boolean;
}) {
  useMusicScene("hall");
  return (
    <main ref={ref} tabIndex={-1} className={`relative flex min-h-screen flex-col items-center bg-[linear-gradient(180deg,#0c0a09_0%,#1c1917_100%)] px-5 pb-12 focus:outline-none sm:px-8 ${compact ? "pt-16" : "pt-20 sm:pt-28"}`}
      style={{ fontFamily: "serif" }}>
      <div className="absolute top-4 right-4 flex items-center gap-2">
        <GameMusicToggle />
        <LanguageSwitcher />
      </div>
      {children}
    </main>
  );
}

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

function subscribeToReducedMotion(notify: () => void) {
  const preference = window.matchMedia(reducedMotionQuery);
  preference.addEventListener("change", notify);
  return () => preference.removeEventListener("change", notify);
}

function hasReducedMotion() {
  return window.matchMedia(reducedMotionQuery).matches;
}

export function HallSequence({ lines, actions, columnClass = "max-w-lg" }: {
  lines: ReactNode[];
  actions: ReactNode[];
  columnClass?: string;
}) {
  const { t } = useTranslation();
  const reducedMotion = useSyncExternalStore(subscribeToReducedMotion, hasReducedMotion, () => false);
  const [revealed, setRevealed] = useState(1);
  const [showImmediately, setShowImmediately] = useState(false);
  const total = lines.length + actions.length;
  const visibleCount = reducedMotion || showImmediately ? total : revealed;
  const linesRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (visibleCount >= total) return;
    const delay = visibleCount <= lines.length ? 430 : 210;
    const timer = window.setTimeout(() => setRevealed(count => count + 1), delay);
    return () => window.clearTimeout(timer);
  }, [lines.length, total, visibleCount]);

  useEffect(() => {
    if (showImmediately) {
      const nextControl = linesRef.current?.querySelector("input") ?? actionsRef.current?.querySelector("button");
      nextControl?.focus();
    }
  }, [showImmediately]);

  const revealClass = showImmediately ? "" : "motion-safe:animate-[hall-line-in_280ms_ease-out_both]";

  return (
    <>
      {visibleCount < total && (
        <button type="button" onClick={() => setShowImmediately(true)}
          className="absolute top-4 left-5 rounded-md px-2 py-1 text-sm text-stone-300 hover:text-amber-100 sm:left-8">
          {t("onboarding.awakening.skipReveal")}
        </button>
      )}
      <div ref={linesRef} aria-live="polite" className={`w-full ${columnClass} space-y-4 text-base leading-relaxed text-amber-100/90 sm:text-lg`}>
        {lines.slice(0, visibleCount).map((line, index) => (
          <div key={index} className={revealClass}>{line}</div>
        ))}
      </div>
      <div ref={actionsRef} className={`mt-6 w-full ${columnClass} space-y-2.5`}>
        {actions.slice(0, Math.max(0, visibleCount - lines.length)).map((action, index) => (
          <div key={index} className={revealClass}>{action}</div>
        ))}
      </div>
    </>
  );
}

export function BrennDialogue({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <div className="flex items-start gap-3">
      <BrennPortrait className="size-11" />
      <div className="min-w-0 flex-1">
        <p className="mb-1 text-sm font-semibold text-amber-300">{t("onboarding.hostName")}</p>
        {children}
      </div>
    </div>
  );
}
