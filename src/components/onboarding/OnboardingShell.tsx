import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { GameSave } from "@/auth/AuthContext";
import SoloDnD from "@/components/SoloDnD";
import { BrennPortrait } from "@/components/game/BrennPortrait";
import { rollAbilityCheck } from "@/game/dice";
import { HallMirror } from "@/components/onboarding/HallMirror";
import {
  BrennDialogue, HallScene, HallSequence, hallPrimaryButtonClass, hallChoiceButtonClass,
} from "@/components/onboarding/HallScene";
import { buildHallPlaytest } from "@/game/hallPlaytest";
import { readHeroAppearance, type HeroAppearance } from "@/game/heroAppearance";

const hallSounds = ["bell", "melody", "mug"] as const;
type HallSound = typeof hallSounds[number];
const wakeCheck = { stat: "con", mod: 0, dc: 10 } as const;
type HallStep = "arrival" | "room" | "adventure";

export function OnboardingShell() {
  const { i18n } = useTranslation();
  const [step, setStep] = useState<HallStep>("arrival");
  const [name, setName] = useState("");
  const [appearance, setAppearance] = useState<HeroAppearance | null>(null);
  const [editingAppearance, setEditingAppearance] = useState(false);
  const [sampleSave, setSampleSave] = useState<GameSave["game_state"] | null>(null);

  useEffect(() => {
    if (!import.meta.env.DEV || !["localhost", "127.0.0.1"].includes(window.location.hostname)) return;
    const sample = new URLSearchParams(window.location.search).get("hall_sample");
    if (sample !== "active" && sample !== "completed") return;

    const language = i18n.language === "ru" ? "ru" : "en";
    const translate = i18n.getFixedT(language);
    const gameState = buildHallPlaytest(sample, translate, language);
    setName(translate("onboarding.lobby.playtest.name"));
    setAppearance(readHeroAppearance(gameState.heroAppearance));
    setSampleSave(gameState);
    setStep("adventure");
  }, [i18n]);

  function confirmAppearance(selected: HeroAppearance) {
    setAppearance(selected);
    setEditingAppearance(false);
    setStep("adventure");
  }

  if (step === "room") {
    return <HallMirror name={name} onConfirm={confirmAppearance} />;
  }

  if (step === "adventure") {
    return (
      <>
        {editingAppearance && <HallMirror name={name} initial={appearance} onConfirm={confirmAppearance}
          onCancel={() => setEditingAppearance(false)} />}
        <div hidden={editingAppearance}>
          <SoloDnD hallLobby fromHallRoom={!sampleSave} hallName={name} appearance={appearance}
            restoreSave={sampleSave ? { game_state: sampleSave } : null}
            onEditAppearance={() => setEditingAppearance(true)} />
        </div>
      </>
    );
  }

  return <HallArrival nameEntry={{
    value: name,
    onChange: setName,
    onConfirm: confirmedName => {
      setName(confirmedName);
      setStep("room");
    },
  }} />;
}

type HallNameEntry = {
  value: string;
  onChange: (value: string) => void;
  onConfirm: (name: string) => void;
};

function HallArrival({ nameEntry }: { nameEntry: HallNameEntry }) {
  const { t } = useTranslation();
  const [sound, setSound] = useState<HallSound | null>(null);
  const [roll, setRoll] = useState<ReturnType<typeof rollAbilityCheck> | null>(null);
  const [introduced, setIntroduced] = useState(false);
  const screenRef = useRef<HTMLElement>(null);
  const stage = introduced ? "introduction" : roll ? "arrival" : sound ? "check" : "opening";

  function moveToScreen() {
    screenRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  let lines: ReactNode[];
  let actions: ReactNode[];
  if (introduced && sound) {
    const welcome = t("onboarding.awakening.welcomeLines", { returnObjects: true }) as string[];
    lines = [
      <BrennDialogue>{t(`onboarding.awakening.sounds.${sound}.reply`)}</BrennDialogue>,
      ...welcome.map(line => <p className="ml-14">{line}</p>),
      <p>{t("onboarding.awakening.nameLead")}</p>,
      <BrennDialogue>
        <p className="font-semibold text-amber-100">{t("onboarding.awakening.nameQuestion")}</p>
        <NameForm {...nameEntry} />
      </BrennDialogue>,
    ];
    actions = [];
  } else if (roll) {
    lines = [
      <p className="text-sm font-semibold text-amber-500">
        {t("onboarding.awakening.result", {
          roll: roll.hitRoll,
          dc: wakeCheck.dc,
          outcome: t(roll.success ? "onboarding.awakening.success" : "onboarding.awakening.failure"),
        })}
      </p>,
      <p>{t(roll.success ? "onboarding.awakening.wakeSuccess" : "onboarding.awakening.wakeFailure")}</p>,
      <p>{t("onboarding.awakening.hallDescription")}</p>,
      <div className="flex justify-center py-2">
        <BrennPortrait className="size-56 max-w-full sm:size-72" />
      </div>,
    ];
    actions = [
      <button type="button"
        onClick={() => {
          setIntroduced(true);
          moveToScreen();
        }}
        className={hallPrimaryButtonClass}>
        {t("onboarding.awakening.continueToIntroduction")}
      </button>,
    ];
  } else if (sound) {
    lines = [
      <p>{t(`onboarding.awakening.sounds.${sound}.focus`)}</p>,
      <p className="text-sm text-stone-300">{t("onboarding.awakening.rollHint", { dc: wakeCheck.dc })}</p>,
    ];
    actions = [
      <button type="button" onClick={() => setRoll(rollAbilityCheck(wakeCheck))}
        className={hallPrimaryButtonClass}>
        {t("onboarding.awakening.roll")}
      </button>,
    ];
  } else {
    const opening = t("onboarding.awakening.opening", { returnObjects: true }) as string[];
    lines = opening.map(line => <p>{line}</p>);
    actions = hallSounds.map(choice => (
      <button type="button" onClick={() => setSound(choice)} className={hallChoiceButtonClass}>
        {t(`onboarding.awakening.sounds.${choice}.label`)}
      </button>
    ));
  }

  return (
    <HallScene ref={screenRef}>
      <HallSequence key={stage} lines={lines} actions={actions} />
    </HallScene>
  );
}

function NameForm({ value, onChange, onConfirm }: HallNameEntry) {
  const { t } = useTranslation();
  const name = value.trim();
  return (
    <form className="mt-3 space-y-3" onSubmit={event => {
      event.preventDefault();
      if (name) onConfirm(name);
    }}>
      <input
        value={value}
        onChange={event => onChange(event.target.value)}
        maxLength={32}
        aria-label={t("onboarding.nameLabel")}
        placeholder={t("onboarding.nameLabel")}
        className="w-full rounded-lg border border-stone-700 bg-stone-950 px-3 py-2.5 text-base text-amber-100 focus-visible:outline-amber-500"
      />
      <button type="submit" disabled={!name}
        className="rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-semibold text-stone-950 hover:bg-amber-500 disabled:opacity-50">
        {t("onboarding.nameConfirm")}
      </button>
      <p className="text-sm text-stone-300">{t("onboarding.guestProgress")}</p>
    </form>
  );
}
