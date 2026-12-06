// ─────────────────────────────────────────────────────────────────
// OnboardingShell — the Hall arrival, profile setup and saved adventure.
// The local preview lets guests reach a generated adventure without a profile.
// ─────────────────────────────────────────────────────────────────

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { AuthProvider, useAuth, type GameSave } from "@/auth/AuthContext";
import { supabase } from "@/integrations/supabase/client";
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
type PreviewStep = "arrival" | "room" | "adventure";
const pendingHallNameKey = "tsl.hall.pending-name";
const previewAppearanceKey = "tsl.hall.preview-appearance";
const previewSaveKey = "tsl.hall.preview-save";

function accountAppearanceKey(userId: string) {
  return `tsl.hall.appearance.${userId}`;
}

function readPendingHallName() {
  try {
    return window.sessionStorage.getItem(pendingHallNameKey)?.trim().slice(0, 32) ?? "";
  } catch {
    return "";
  }
}

function storePendingHallName(name: string) {
  try {
    if (name) window.sessionStorage.setItem(pendingHallNameKey, name);
    else window.sessionStorage.removeItem(pendingHallNameKey);
  } catch {
    // Profile setup can still ask for the name after sign-in.
  }
}

export function OnboardingShell() {
  const { t, i18n } = useTranslation();
  const { loading, user, profile, save, isPreview, signInGoogle, refreshProfile } = useAuth();
  const [previewSave, setPreviewSave] = useState<GameSave["game_state"] | null>(null);
  const [appearanceLoadedFor, setAppearanceLoadedFor] = useState<string | undefined>();
  const [previewStep, setPreviewStep] = useState<PreviewStep>("arrival");
  const [appearance, setAppearance] = useState<HeroAppearance | null>(null);
  const [editingAppearance, setEditingAppearance] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [creatingProfile, setCreatingProfile] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const restoredNameForUser = useRef<string | null>(null);
  const userId = user?.id;
  const hallSample = isPreview ? new URLSearchParams(window.location.search).get("hall_sample") : null;

  const savePreview = useCallback((gameState: GameSave["game_state"]) => {
    try {
      window.sessionStorage.setItem(previewSaveKey, JSON.stringify(gameState));
    } catch {
      // The current playtest can continue when browser storage is unavailable.
    }
  }, []);

  useEffect(() => {
    try {
      if (isPreview) {
        if (!import.meta.env.DEV || !["localhost", "127.0.0.1"].includes(window.location.hostname)) return;
        if (hallSample === "first") return;
        if (hallSample === "active" || hallSample === "completed") {
          const language = i18n.language === "ru" ? "ru" : "en";
          const gameState = buildHallPlaytest(hallSample, i18n.getFixedT(language), language);
          setNameDraft(i18n.getFixedT(language)("onboarding.lobby.playtest.name"));
          setAppearance(readHeroAppearance(gameState.heroAppearance));
          setPreviewSave(gameState);
          setPreviewStep("adventure");
          return;
        }
        const draft = JSON.parse(window.sessionStorage.getItem(previewAppearanceKey) ?? "null");
        if (!draft || typeof draft.name !== "string" || !draft.name.trim()) return;
        const saved = readHeroAppearance(draft.appearance);
        setNameDraft(draft.name.trim().slice(0, 32));
        setAppearance(saved);
        setPreviewStep(saved ? "adventure" : "room");
        if (saved) setPreviewSave(JSON.parse(window.sessionStorage.getItem(previewSaveKey) ?? "null"));
      } else if (userId) {
        setAppearance(readHeroAppearance(JSON.parse(window.localStorage.getItem(accountAppearanceKey(userId)) ?? "null")));
      } else {
        setAppearance(null);
      }
    } catch {
      setAppearance(null);
    } finally {
      setAppearanceLoadedFor(userId);
    }
  }, [isPreview, userId, i18n, hallSample]);

  function storePreview(name: string, selected: HeroAppearance | null) {
    if (hallSample) return;
    try {
      window.sessionStorage.setItem(previewAppearanceKey, JSON.stringify({ name, appearance: selected }));
    } catch {
      // The current playtest can continue when browser storage is unavailable.
    }
  }

  function confirmAppearance(selected: HeroAppearance) {
    setAppearance(selected);
    setEditingAppearance(false);
    if (isPreview) {
      storePreview(nameDraft.trim(), selected);
      setPreviewStep("adventure");
    } else if (userId) {
      try {
        window.localStorage.setItem(accountAppearanceKey(userId), JSON.stringify(selected));
      } catch {
        // The current visit retains the selected appearance in memory.
      }
    }
  }

  const createProfile = useCallback(async (name: string) => {
    if (!user) return;
    setCreatingProfile(true);
    setProfileError(null);
    try {
      const { error } = await supabase.from("profiles")
        .upsert({ id: user.id, spirit_name: name }, { onConflict: "id", ignoreDuplicates: true });
      if (error) {
        setProfileError(t("onboarding.nameSaveError"));
        return;
      }
      await refreshProfile();
      storePendingHallName("");
    } catch {
      setProfileError(t("onboarding.nameSaveError"));
    } finally {
      setCreatingProfile(false);
    }
  }, [user, refreshProfile, t]);

  useEffect(() => {
    if (isPreview || loading || !user || restoredNameForUser.current === user.id) return;
    restoredNameForUser.current = user.id;
    if (profile) {
      storePendingHallName("");
      return;
    }
    const pendingName = readPendingHallName();
    if (pendingName) {
      setNameDraft(pendingName);
      void createProfile(pendingName);
    }
  }, [isPreview, loading, user, profile, createProfile]);

  if (isPreview) {
    const localPreview = import.meta.env.DEV && ["localhost", "127.0.0.1"].includes(window.location.hostname);
    if (!localPreview) return <HallArrival />;

    if (previewStep === "room") {
      return <HallMirror name={nameDraft.trim()} initial={appearance} onConfirm={confirmAppearance} />;
    }
    if (previewStep === "adventure") {
      return (
        <AuthProvider localPlaytest>
          {editingAppearance && <HallMirror name={nameDraft.trim()} initial={appearance} onConfirm={confirmAppearance}
            onCancel={() => setEditingAppearance(false)} />}
          <div hidden={editingAppearance}>
            <SoloDnD hallLobby fromHallRoom={!previewSave} hallName={nameDraft.trim()} appearance={appearance}
              restoreSave={previewSave ? { game_state: previewSave } : null}
              onSaveLocal={hallSample ? undefined : savePreview}
              onEditAppearance={() => setEditingAppearance(true)} />
          </div>
        </AuthProvider>
      );
    }
    return <HallArrival nameEntry={{
      value: nameDraft,
      onChange: setNameDraft,
      onConfirm: name => {
        setNameDraft(name);
        setPreviewSave(null);
        if (!hallSample) {
          try { window.sessionStorage.removeItem(previewSaveKey); } catch { /* Storage is optional in preview. */ }
        }
        storePreview(name, null);
        setPreviewStep("room");
      },
    }} />;
  }

  if (loading) return <div className="min-h-screen bg-stone-950" />;

  if (!user) {
    return (
      <HallArrival
        nameEntry={{
          value: nameDraft,
          onChange: setNameDraft,
          busy: signingIn,
          error: authError,
          submitLabel: t("onboarding.signIn"),
          onConfirm: async name => {
            storePendingHallName(name);
            setAuthError(null);
            setSigningIn(true);
            try {
              const result = await signInGoogle();
              if (result.error) setAuthError(result.error);
            } catch {
              setAuthError(t("onboarding.signInError"));
            } finally {
              setSigningIn(false);
            }
          },
        }}
      />
    );
  }

  if (!profile) {
    return (
      <NameDialogue
        value={nameDraft}
        onChange={setNameDraft}
        busy={creatingProfile}
        error={profileError}
        onConfirm={createProfile}
      />
    );
  }

  if (appearanceLoadedFor !== userId) return <div className="min-h-screen bg-stone-950" />;

  const savedAppearance = appearance ?? readHeroAppearance(save?.game_state.heroAppearance);
  if (!savedAppearance && !save) {
    return <HallMirror name={profile.spirit_name} onConfirm={confirmAppearance} />;
  }

  return (
    <>
      {editingAppearance && <HallMirror name={profile.spirit_name} initial={savedAppearance}
        onConfirm={confirmAppearance} onCancel={() => setEditingAppearance(false)} />}
      <div hidden={editingAppearance}>
        <SoloDnD key={userId} hallLobby fromHallRoom={!save} restoreSave={save}
          appearance={savedAppearance} onEditAppearance={() => setEditingAppearance(true)} />
      </div>
    </>
  );
}

// ─── Screen components ──────────────────────────────────────────

type HallNameEntry = {
  value: string;
  onChange: (value: string) => void;
  onConfirm: (name: string) => void;
  busy?: boolean;
  error?: string | null;
  submitLabel?: string;
};

function HallArrival({ nameEntry }: { nameEntry?: HallNameEntry }) {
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
        {nameEntry && <NameForm {...nameEntry} />}
      </BrennDialogue>,
    ];
    actions = nameEntry?.submitLabel ? [] : [
      <button type="button"
        onClick={() => {
          nameEntry?.onChange("");
          setIntroduced(false);
          setRoll(null);
          setSound(null);
          moveToScreen();
        }}
        className="w-full rounded-xl border border-amber-800 bg-stone-900 px-4 py-3 font-semibold text-amber-200 hover:border-amber-600">
        {t("onboarding.awakening.replay")}
      </button>,
    ];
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

function NameForm({ value, onChange, onConfirm, busy, error, submitLabel }: HallNameEntry) {
  const { t } = useTranslation();
  const name = value.trim();
  return (
    <form className="mt-3 space-y-3" onSubmit={event => {
      event.preventDefault();
      if (!busy && name) onConfirm(name);
    }}>
      <input
        value={value}
        onChange={event => onChange(event.target.value)}
        disabled={busy}
        maxLength={32}
        aria-label={t("onboarding.nameLabel")}
        placeholder={t("onboarding.nameLabel")}
        className="w-full rounded-lg border border-stone-700 bg-stone-950 px-3 py-2.5 text-base text-amber-100 focus-visible:outline-amber-500"
      />
      <button type="submit" disabled={busy || !name}
        className="rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-semibold text-stone-950 hover:bg-amber-500 disabled:opacity-50">
        {submitLabel ?? t("onboarding.nameConfirm")}
      </button>
      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
    </form>
  );
}

function NameDialogue(entry: HallNameEntry) {
  const { t } = useTranslation();
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-stone-950 to-stone-900 px-5 py-12 font-serif">
      <div className="w-full max-w-lg text-amber-100">
        <BrennDialogue>
          <p>{t("onboarding.awakening.nameQuestion")}</p>
          <NameForm {...entry} />
        </BrennDialogue>
      </div>
    </main>
  );
}
