import { useEffect, useRef, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import roomImage from "@/assets/hall-room.jpg";
import { HeroPortrait } from "@/components/game/HeroPortrait";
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
  onRest: () => void;
  onLeaveRoom: () => void;
  onEditAppearance?: () => void;
};

const surface = "bg-[linear-gradient(135deg,#1c1917_0%,#0c0a09_100%)]";
const panel = `rounded-2xl border border-stone-700 p-5 ${surface}`;
const secondary = `${hallChoiceSurfaceClass} ${surface} min-h-10 px-4 py-2 text-sm pointer-coarse:min-h-11`;
const primary = "min-h-10 rounded-xl bg-[linear-gradient(135deg,#d97706_0%,#92400e_100%)] px-4 py-2 text-sm font-bold text-stone-950 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 pointer-coarse:min-h-11";

export function HallLobby({
  name, appearance, active, completion, earnedTitle, rested, inRoom, onClasses, onResume, onRest, onLeaveRoom, onEditAppearance,
}: Props) {
  const { t } = useTranslation();
  const screen = useRef<HTMLElement>(null);
  useEffect(() => {
    screen.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [inRoom]);

  const title = earnedTitle ? t(hallTitleKeys(earnedTitle)) : null;

  function action(label: string, onClick: () => void, prominent = false): ReactNode {
    return <button type="button" onClick={onClick} className={prominent ? primary : secondary}>{t(label)}</button>;
  }

  return (
    <HallScene ref={screen}>
      <div className="w-full max-w-[26rem] space-y-4 text-amber-100">
        <header className="mb-5 text-center">
          <h1 className="text-4xl font-bold leading-tight">{t("onboarding.hall")}</h1>
          <div className="mx-auto mt-4 h-px w-16 bg-amber-700/50" />
        </header>
        <section className="flex items-center justify-center gap-4 text-left">
          {appearance && <HeroPortrait appearance={appearance} alt={t("onboarding.mirror.heroPortrait", { name })}
            className="size-24 shrink-0 rounded-xl border border-stone-700 sm:size-28" />}
          <div className="min-w-0 space-y-1">
            <h2 className="break-words text-2xl">{name}</h2>
            {appearance && <p className="text-sm text-stone-300">{t(`onboarding.mirror.peoples.${appearance.people}`)}</p>}
            {title && <p className="text-sm font-semibold text-amber-300">{title}</p>}
            {onEditAppearance && !inRoom && <button type="button" onClick={onEditAppearance}
              className="min-h-9 text-left text-sm text-stone-300 underline decoration-stone-600 underline-offset-4 hover:text-amber-200">
              {t(appearance ? "onboarding.mirror.edit" : "onboarding.mirror.choose")}
            </button>}
          </div>
        </section>

        {inRoom ? (
          <section className={`${panel} space-y-4`}>
            <h2 className="text-xl font-bold">{t("onboarding.lobby.roomTitle")}</h2>
            <img src={roomImage} alt="" className="aspect-[16/9] w-full rounded-xl object-cover" />
            <p className="leading-relaxed text-stone-300">{t("onboarding.lobby.roomNarrative")}</p>
            <div className="flex flex-wrap gap-2">
              {action("onboarding.lobby.chooseClass", onClasses, true)}
              {action("onboarding.lobby.back", onLeaveRoom)}
            </div>
          </section>
        ) : active ? (
          <div className="space-y-3">
            <section className={`${panel} space-y-3`}>
              <h2 className="text-xl font-bold">{t("onboarding.lobby.active")}</h2>
              {active.arc?.setting && <p className="font-semibold">{active.arc.setting}</p>}
              {active.arc?.goal && <p className="text-sm leading-relaxed text-stone-300">{active.arc.goal}</p>}
              <p className="text-sm text-stone-300">{active.className}</p>
              {action("onboarding.lobby.resume", onResume, true)}
            </section>
            <section className={`${panel} space-y-3`}>
              <h2 className="text-xl font-bold">{t("onboarding.lobby.newJourney")}</h2>
              {action("onboarding.lobby.chooseClass", onClasses)}
            </section>
          </div>
        ) : completion ? (
          <>
            <section className={`${panel} space-y-4`}>
              {!rested && <BrennDialogue>
                <p className="leading-relaxed">{t(`onboarding.lobby.reaction.${completion.kind}`, { title })}</p>
              </BrennDialogue>}
              <div className="flex flex-wrap gap-2">
                {!rested && action("onboarding.lobby.rest", onRest)}
                {action(rested ? "onboarding.lobby.chooseClass" : "onboarding.lobby.chooseClassNow", onClasses, true)}
              </div>
            </section>
            {completion.epilogue && <details className={panel}>
              <summary className="cursor-pointer font-semibold">{t("onboarding.lobby.lastJourney")}</summary>
              {completion.kind === "defeat" && <p className="mt-3 text-sm text-stone-300">{t("heroSave.defeatRecorded")}</p>}
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-stone-300">{completion.epilogue}</p>
            </details>}
          </>
        ) : (
          <section className={`${panel} space-y-4`}>
            <BrennDialogue><p className="leading-relaxed">{t("onboarding.lobby.firstGreeting", { name })}</p></BrennDialogue>
            {action("onboarding.lobby.chooseClass", onClasses, true)}
          </section>
        )}
      </div>
    </HallScene>
  );
}
