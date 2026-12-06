import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { BedDouble, DoorOpen, MessageCircle } from "lucide-react";
import hallImage from "@/assets/hall-brenn.jpg";
import { HallRoomArtwork } from "./HallRoomArtwork";
import { HeroPortrait } from "@/components/game/HeroPortrait";
import { SceneEffects, SceneFlame } from "@/components/game/SceneEffects";
import type { Arc } from "@/game/arcs";
import { hallTitleKeys, type HallCompletion } from "@/game/hallCompletion";
import type { HeroAppearance } from "@/game/heroAppearance";
import { BrennDialogue, HallScene, hallChoiceSurfaceClass } from "./HallScene";

type Props = {
  name: string;
  appearance?: HeroAppearance | null;
  active: { arc: Arc | null; className: string } | null;
  completion: HallCompletion | null;
  rested: boolean;
  earnedTitle: HallCompletion | null;
  inRoom: boolean;
  onClasses: () => void;
  onResume: () => void;
  onEnterRoom: () => void;
  onRest: () => void;
  onLeaveRoom: () => void;
  onEditAppearance?: () => void;
};

const surface = "bg-[linear-gradient(135deg,#1c1917_0%,#0c0a09_100%)]";
const panel = `rounded-2xl border border-stone-700 p-5 ${surface}`;
const secondary = `${hallChoiceSurfaceClass} ${surface} min-h-10 px-4 py-2 text-sm pointer-coarse:min-h-11`;
const primary = "min-h-10 rounded-xl bg-[linear-gradient(135deg,#d97706_0%,#92400e_100%)] px-4 py-2 text-sm font-bold text-stone-950 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 pointer-coarse:min-h-11";
const locationButton = "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border px-2 py-1.5 text-center text-xs font-bold leading-tight shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 sm:px-4 sm:text-base";
const locationSecondary = `${locationButton} border-stone-500 bg-stone-950/95 text-amber-100 hover:border-amber-400`;
const locationPrimary = `${locationButton} border-amber-500 bg-gradient-to-br from-amber-500 to-amber-700 text-stone-950 hover:brightness-110`;
const locationIcon = "hidden size-4 shrink-0 sm:block";

export function HallLobby({
  name, appearance, active, completion, earnedTitle, rested, inRoom,
  onClasses, onResume, onEnterRoom, onRest, onLeaveRoom, onEditAppearance,
}: Props) {
  const { t } = useTranslation();
  const screen = useRef<HTMLElement>(null);
  const dialogueId = useId();
  const [showDialogue, setShowDialogue] = useState(true);
  useEffect(() => {
    screen.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [inRoom]);

  const title = earnedTitle ? t(hallTitleKeys(earnedTitle)) : null;
  const canRest = completion && !active;
  const greeting = active ? t("onboarding.lobby.activeGreeting", { name })
    : completion ? t(`onboarding.lobby.reaction.${completion.kind}`, { title })
      : t("onboarding.lobby.firstGreeting", { name });

  function action(label: string, onClick: () => void, prominent = false): ReactNode {
    return <button type="button" data-choice-sound onClick={onClick} className={prominent ? primary : secondary}>{t(label)}</button>;
  }

  return (
    <HallScene ref={screen} compact>
      <div className={`w-full space-y-4 text-amber-100 ${inRoom ? "max-w-lg" : "max-w-4xl"}`}>
        <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <h1 className="text-3xl font-bold leading-tight sm:text-4xl">
            {t(inRoom ? "onboarding.lobby.roomTitle" : "onboarding.hall")}
          </h1>
          <div className="flex min-w-0 items-center gap-3">
            {appearance && <HeroPortrait appearance={appearance} alt={t("onboarding.mirror.heroPortrait", { name })}
              className="size-12 shrink-0 rounded-lg border border-stone-700 sm:size-14" />}
            <div className="min-w-0">
              <h2 className="break-words text-lg leading-tight">{name}</h2>
              {appearance && <p className="text-sm text-stone-300">{t(`onboarding.mirror.peoples.${appearance.people}`)}</p>}
              {title && <p className="text-sm font-semibold text-amber-300">{title}</p>}
              {onEditAppearance && !inRoom && <button type="button" data-choice-sound onClick={onEditAppearance}
                className="min-h-8 text-left text-sm text-stone-300 underline decoration-stone-600 underline-offset-4 hover:text-amber-200">
                {t(appearance ? "onboarding.mirror.edit" : "onboarding.mirror.choose")}
              </button>}
            </div>
          </div>
        </header>

        {inRoom ? (
          <section className="space-y-4">
            <HallRoomArtwork className="aspect-[16/9] rounded-xl" />
            <p className="leading-relaxed text-stone-300" aria-live="polite">
              {t(canRest && rested ? "onboarding.lobby.roomRested" : "onboarding.lobby.roomNarrative")}
            </p>
            <div className="flex flex-wrap gap-2">
              {action("onboarding.lobby.back", onLeaveRoom)}
              {canRest && !rested && action("onboarding.lobby.rest", onRest)}
              {action("onboarding.lobby.chooseClass", onClasses, true)}
            </div>
          </section>
        ) : (
          <>
            <div className="relative isolate rounded-xl border border-stone-700 bg-stone-900">
              <img src={hallImage} alt={t("onboarding.lobby.hallImage")} width={1536} height={864}
                className="block h-auto w-full rounded-[inherit]" />
              <SceneEffects>
                <span className="scene-hall-heat">
                  <span />
                  <span />
                  <span />
                </span>
                <span className="scene-hall-smoke">
                  <span />
                  <span />
                </span>
                <SceneFlame location="hall-hearth" />
                <span className="scene-hall-light scene-hall-light--lantern" />
                <span className="scene-hall-light scene-hall-light--chandelier" />
                <SceneFlame location="hall-lantern" />
                <SceneFlame location="hall-candle" style={{ left: "60.3%", bottom: "96.6%" }} />
                <SceneFlame location="hall-candle" style={{ left: "62.75%", bottom: "96.1%" }} />
                <SceneFlame location="hall-candle" style={{ left: "70.6%", bottom: "96.7%" }} />
                <SceneFlame location="hall-candle" style={{ left: "72.65%", bottom: "97.3%" }} />
                <span className="scene-hall-sky">
                  <span className="scene-hall-clouds" />
                  <span className="scene-hall-clouds scene-hall-clouds--near" />
                </span>
              </SceneEffects>
              <div className="absolute inset-x-0 bottom-0 grid grid-cols-3 items-end justify-items-center gap-1 rounded-b-[inherit] bg-gradient-to-t from-stone-950/85 to-transparent px-1 pb-1.5 pt-5 sm:grid-cols-[1fr_2.5fr_1fr] sm:pb-4">
                <button type="button" data-choice-sound className={locationSecondary} onClick={onEnterRoom}>
                  <BedDouble className={locationIcon} aria-hidden="true" />{t("onboarding.lobby.myRoom")}
                </button>
                <button type="button" data-choice-sound className={locationSecondary}
                  aria-expanded={showDialogue} aria-controls={dialogueId} onClick={() => setShowDialogue(open => !open)}>
                  <MessageCircle className={locationIcon} aria-hidden="true" />{t("onboarding.lobby.brenn")}
                </button>
                <button type="button" data-choice-sound className={locationPrimary} onClick={onClasses}>
                  <DoorOpen className={locationIcon} aria-hidden="true" />{t("onboarding.lobby.newJourney")}
                </button>
              </div>
            </div>
            <section id={dialogueId} hidden={!showDialogue} className={`${panel} !p-3 sm:!p-4`}>
              <BrennDialogue><p className="leading-relaxed">{greeting}</p></BrennDialogue>
            </section>
            {active ? (
              <section className={`${panel} flex flex-wrap items-center justify-between gap-3`}>
                <div>
                  <h2 className="text-lg font-bold">{t("onboarding.lobby.active")}</h2>
                  <p className="text-sm text-stone-300">{[active.arc?.setting, active.className].filter(Boolean).join(" · ")}</p>
                  {active.arc?.goal && <p className="mt-1 text-sm leading-relaxed text-stone-300">{active.arc.goal}</p>}
                </div>
                {action("onboarding.lobby.resume", onResume)}
              </section>
            ) : completion?.epilogue && (
              <details className={panel}>
                <summary className="cursor-pointer font-semibold">{t("onboarding.lobby.lastJourney")}</summary>
                {completion.kind === "defeat" && <p className="mt-3 text-sm text-stone-300">{t("heroSave.defeatRecorded")}</p>}
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-stone-300">{completion.epilogue}</p>
              </details>
            )}
          </>
        )}
      </div>
    </HallScene>
  );
}
