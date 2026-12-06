import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { AuthProvider, useAuth, type GameSave, type Profile } from "@/auth/AuthContext";
import { saveFinishedHero } from "@/auth/saveFinishedHero";
import { clearPendingHero, readPendingHero, stagePendingHero, type FinishedHero } from "@/game/finishedHero";
import SoloDnD from "@/components/SoloDnD";
import { BrennPortrait } from "@/components/game/BrennPortrait";
import { rollAbilityCheck } from "@/game/dice";
import { GameMusicProvider } from "@/components/game/GameMusic";
import { HallMirror } from "@/components/onboarding/HallMirror";
import {
  BrennDialogue, HallScene, HallSequence, hallPrimaryButtonClass, hallChoiceButtonClass,
} from "@/components/onboarding/HallScene";
import { buildHallPlaytest, type HallPlaytest } from "@/game/hallPlaytest";
import { readHeroAppearance, type HeroAppearance } from "@/game/heroAppearance";

const hallSounds = ["bell", "melody", "mug"] as const;
type HallSound = typeof hallSounds[number];
const wakeCheck = { stat: "con", mod: 0, dc: 10 } as const;
type HallStep = "arrival" | "room" | "adventure";

export function OnboardingShell() {
  const [sample, setSample] = useState<HallPlaytest | null>(null);
  useEffect(() => {
    if (!import.meta.env.DEV || !["localhost", "127.0.0.1"].includes(window.location.hostname)) return;
    const stage = new URLSearchParams(window.location.search).get("hall_sample");
    if (stage === "active" || stage === "completed" || stage === "victory" || stage === "defeat") setSample(stage);
  }, []);

  return (
    <GameMusicProvider>
      {sample ? <AuthProvider guest><HallAdventure sample={sample} /></AuthProvider> : <HallAdventure />}
    </GameMusicProvider>
  );
}

function HallAdventure({ sample }: { sample?: HallPlaytest }) {
  const { t, i18n } = useTranslation();
  const { loading, user, profile, save, signInGoogle } = useAuth();
  const [storageReady, setStorageReady] = useState(false);
  const [pending, setPending] = useState<FinishedHero | null>(null);
  const [accountError, setAccountError] = useState(false);
  const [notice, setNotice] = useState<"saved" | "existing" | "sampleSaved" | null>(null);
  const saving = useRef(false);
  const [step, setStep] = useState<HallStep>("arrival");
  const [name, setName] = useState("");
  const [appearance, setAppearance] = useState<HeroAppearance | null>(null);
  const [editingAppearance, setEditingAppearance] = useState(false);
  const [savedHero, setSavedHero] = useState<GameSave["game_state"] | null>(null);
  const [savedGender, setSavedGender] = useState<GameSave["gender"] | undefined>();
  const [accountHero, setAccountHero] = useState(false);
  const [heroVersion, setHeroVersion] = useState(0);
  const [showEnding, setShowEnding] = useState(false);
  const restoreSave = useMemo(() => savedHero ? { game_state: savedHero, gender: savedGender } : null,
    [savedHero, savedGender]);

  function openHero(gameState: GameSave["game_state"], heroName: string, account: boolean, gender?: GameSave["gender"], ending = false) {
    setName(heroName);
    setAppearance(readHeroAppearance(gameState.heroAppearance));
    setSavedHero(gameState);
    setSavedGender(gender);
    setAccountHero(account);
    setShowEnding(ending);
    setHeroVersion(version => version + 1);
    setStep("adventure");
  }

  useEffect(() => {
    if (sample) {
      const language = i18n.language === "ru" ? "ru" : "en";
      const translate = i18n.getFixedT(language);
      openHero(buildHallPlaytest(sample, translate, language), translate("onboarding.lobby.playtest.name"),
        false, undefined, sample === "victory" || sample === "defeat");
    } else {
      setPending(readPendingHero());
    }
    setStorageReady(true);
  }, [i18n, sample]);

  function openAccount(profile: Profile, save: GameSave) {
    const name = save.game_state.heroName;
    openHero(save.game_state, typeof name === "string" && name.trim() ? name : profile.spirit_name, true, save.gender);
  }

  useEffect(() => {
    if (!storageReady || loading || sample) return;
    if (!pending) {
      if (step === "arrival" && user && !user.is_anonymous && profile && save) openAccount(profile, save);
      return;
    }
    if (!user || user.is_anonymous || accountError || saving.current) return;
    saving.current = true;
    void saveFinishedHero(user.id, pending).then(result => {
      setNotice(result.save.game_state.heroImportId === pending.id ? "saved" : "existing");
      clearPendingHero();
      openAccount(result.profile, result.save);
      setPending(null);
    }).catch(() => setAccountError(true)).finally(() => { saving.current = false; });
  }, [storageReady, loading, user, profile, save, pending, accountError, sample, step]);

  async function saveHero(hero: FinishedHero) {
    if (sample) {
      openHero(hero.gameState, hero.name, false, hero.address);
      setNotice("sampleSaved");
      return;
    }
    stagePendingHero(hero);
    if (user && !user.is_anonymous) {
      setPending(hero);
      return;
    }
    try {
      const result = await signInGoogle();
      if (result.error) throw new Error(result.error);
      setPending(hero);
    } catch (error) {
      clearPendingHero();
      throw error;
    }
  }

  function confirmAppearance(selected: HeroAppearance) {
    setAppearance(selected);
    setEditingAppearance(false);
    setStep("adventure");
  }

  if (!storageReady || (loading && !sample)) return <div className="min-h-screen bg-stone-950" />;

  if (pending) {
    const authorized = !!user && !user.is_anonymous;
    return (
      <HallScene>
        <div className="w-full max-w-sm space-y-3 text-amber-100">
          <h1 className="text-2xl font-bold">{t("heroSave.title")}</h1>
          {accountError && <p role="alert" className="text-sm text-red-300">{t("heroSave.error")}</p>}
          {authorized && !accountError ? <p role="status">{t("heroSave.saving")}</p> : (
            <>
              <button type="button" className={hallPrimaryButtonClass} onClick={() => {
                setAccountError(false);
                if (!authorized) void signInGoogle().then(result => {
                  if (result.error) setAccountError(true);
                }).catch(() => setAccountError(true));
              }}>{t(authorized ? "heroSave.retry" : "heroSave.google")}</button>
              <button type="button" className={hallChoiceButtonClass} onClick={() => {
                clearPendingHero();
                setPending(null);
                setAccountError(false);
                openHero(pending.gameState, pending.name, false, pending.address);
              }}>{t("onboarding.lobby.back")}</button>
            </>
          )}
        </div>
      </HallScene>
    );
  }

  if (step === "room") return <HallMirror name={name} onConfirm={confirmAppearance} />;

  if (step === "adventure") {
    return (
      <>
        {notice && <div role="status" className="fixed bottom-4 left-4 z-40 max-w-xs rounded-xl border border-stone-700 bg-stone-900 p-3 text-sm text-amber-100">
          {t(`heroSave.${notice}`)}
          <button type="button" className="ml-3" onClick={() => setNotice(null)} aria-label={t("common.close")}>×</button>
        </div>}
        {editingAppearance && <HallMirror name={name} initial={appearance} onConfirm={confirmAppearance}
          onCancel={() => setEditingAppearance(false)} />}
        <div hidden={editingAppearance}>
          <SoloDnD key={heroVersion} hallLobby fromHallRoom={!savedHero} hallName={name} appearance={appearance}
            restoreSave={restoreSave}
            showEndingOnRestore={showEnding} onSaveHero={accountHero ? undefined : saveHero}
            sampleSaveHero={!!sample} onEditAppearance={() => setEditingAppearance(true)} />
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
        <BrennPortrait animateFire className="w-56 max-w-full sm:w-72" />
      </div>,
    ];
    actions = [
      <button type="button" data-choice-sound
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
      <button type="button" data-choice-sound onClick={() => setSound(choice)} className={hallChoiceButtonClass}>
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
      <button type="submit" data-choice-sound disabled={!name}
        className="rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-semibold text-stone-950 hover:bg-amber-500 disabled:opacity-50">
        {t("onboarding.nameConfirm")}
      </button>
      <p className="text-sm text-stone-300">{t("onboarding.guestProgress")}</p>
    </form>
  );
}
