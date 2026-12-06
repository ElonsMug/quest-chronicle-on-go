import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import roomImage from "@/assets/hall-room.jpg";
import {
  BrennDialogue, HallScene, HallSequence, hallChoiceSurfaceClass,
} from "@/components/onboarding/HallScene";
import { HeroPortrait } from "@/components/game/HeroPortrait";
import {
  heroPeoples, portraitGenders, portraitOptions,
  type HeroAppearance, type HeroPeople, type PortraitGender, type PortraitOption,
} from "@/game/heroAppearance";

type MirrorStep = "room" | "people" | "gender" | "portrait";

const compactChoice = `min-h-9 px-3 py-1.5 text-sm pointer-coarse:min-h-11 ${hallChoiceSurfaceClass}`;
const compactPrimary = "min-h-9 rounded-xl border border-amber-800/80 bg-gradient-to-br from-amber-700 to-amber-900 px-3.5 py-1.5 text-sm font-semibold text-amber-50 enabled:hover:brightness-110 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 pointer-coarse:min-h-11";

export function HallMirror({ name, initial, onConfirm, onCancel }: {
  name: string;
  initial?: HeroAppearance | null;
  onConfirm: (appearance: HeroAppearance) => void;
  onCancel?: () => void;
}) {
  const { t } = useTranslation();
  const [step, setStep] = useState<MirrorStep>(onCancel ? "people" : "room");
  const [people, setPeople] = useState<HeroPeople | null>(initial?.people ?? null);
  const [gender, setGender] = useState<PortraitGender | null>(initial?.gender ?? null);
  const [option, setOption] = useState<PortraitOption | null>(initial?.option ?? null);
  const screen = useRef<HTMLElement>(null);

  useEffect(() => {
    screen.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [step]);

  const appearance = people && gender && option ? { people, gender, option } : null;
  const reflection: HeroAppearance | null = people ? { people, gender: gender ?? "male", option: option ?? 1 } : null;
  const isRoom = step === "room";
  const showChosenPortrait = step === "portrait" && appearance !== null;
  const title = isRoom ? t("onboarding.room.title") : t(`onboarding.mirror.${step}Title`);

  function goBack() {
    if (step === "portrait") setStep("gender");
    else if (step === "gender") setStep("people");
    else if (onCancel) onCancel();
    else setStep("room");
  }

  let choices: ReactNode;
  if (step === "people") {
    choices = (
      <div className="flex flex-wrap gap-2" role="group" aria-labelledby="mirror-heading">
        {heroPeoples.map(value => (
          <button key={value} type="button" className={compactChoice} aria-pressed={people === value}
            onClick={() => {
              if (people !== value) setOption(null);
              setPeople(value);
            }}>
            {t(`onboarding.mirror.peoples.${value}`)}
          </button>
        ))}
      </div>
    );
  } else if (step === "gender") {
    choices = (
      <div className="flex flex-wrap gap-2" role="group" aria-labelledby="mirror-heading">
        {portraitGenders.map(value => (
          <button key={value} type="button" className={compactChoice} aria-pressed={gender === value}
            onClick={() => {
              if (gender !== value) setOption(null);
              setGender(value);
            }}>
            {t(`onboarding.mirror.genders.${value}`)}
          </button>
        ))}
      </div>
    );
  } else if (step === "portrait" && people && gender) {
    choices = (
      <div className="mx-auto grid w-full max-w-sm grid-cols-3 gap-2" role="group" aria-labelledby="mirror-heading">
        {portraitOptions.map(value => (
          <button key={value} type="button"
            className={`min-w-0 overflow-hidden ${hallChoiceSurfaceClass}`}
            aria-pressed={option === value} onClick={() => setOption(value)}>
            <HeroPortrait appearance={{ people, gender, option: value }} className="aspect-square" />
            <span className="block px-1 py-2 text-center text-sm">{t("onboarding.mirror.option", { number: value })}</span>
          </button>
        ))}
      </div>
    );
  }

  const artwork = (
    <div className={`relative w-full overflow-hidden rounded-lg border border-amber-900/60 bg-stone-900 ${isRoom ? "aspect-[4/3] sm:aspect-[31/20]" : "aspect-[4/3] sm:aspect-[9/5]"}`}>
      <div className={`absolute left-0 top-1/2 aspect-[4/3] w-full -translate-y-1/2 origin-[69%_40%] ${isRoom ? "" : "scale-110"}`}>
        <img src={roomImage} alt="" width={1448} height={1086} className="h-full w-full object-cover" />
        {!isRoom && reflection && (
          <div className="pointer-events-none absolute left-[61.5%] top-[14.5%] h-[52%] w-[17%] overflow-hidden rounded-[50%]"
            style={{ maskImage: "radial-gradient(ellipse, black 46%, transparent 75%)" }}>
            <HeroPortrait appearance={reflection} className="h-full"
              imageClassName={`object-[50%_15%] ${showChosenPortrait ? "opacity-90" : "opacity-75 brightness-50 saturate-50 blur-[2px]"}`} />
          </div>
        )}
        {isRoom && (
          <button type="button" onClick={() => setStep("people")} aria-label={t("onboarding.mirror.approach")}
            className="absolute left-[59%] top-[11%] h-[59%] w-[23%] rounded-[50%] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 hover:bg-amber-400/10" />
        )}
      </div>
    </div>
  );
  const heading = <h1 id="mirror-heading" className="text-2xl font-semibold text-amber-100">{title}</h1>;
  const lines = isRoom ? [
    <div className="space-y-4">
      <p>{t("onboarding.room.key")}</p>
      <BrennDialogue>{t("onboarding.room.keyReply", { name })}</BrennDialogue>
    </div>,
    heading,
    <p>{t("onboarding.mirror.room")}</p>,
    artwork,
  ] : [heading, artwork];

  const ready = step === "people" ? people : step === "gender" ? gender : appearance;
  function advance() {
    if (step === "room") setStep("people");
    else if (step === "people") setStep("gender");
    else if (step === "gender") setStep("portrait");
    else if (appearance) onConfirm(appearance);
  }

  const actions = [
    ...(isRoom ? [] : [choices]),
    <div className="flex flex-wrap items-center justify-end gap-2">
      {!isRoom && (
        <button type="button" onClick={goBack}
          className="min-h-9 rounded-lg px-2.5 text-sm text-stone-300 hover:text-amber-200 focus-visible:outline-amber-400 pointer-coarse:min-h-11">
          {t("onboarding.mirror.back")}
        </button>
      )}
      <button type="button" className={compactPrimary} disabled={!isRoom && !ready} onClick={advance}>
        {t(isRoom ? "onboarding.mirror.look" : step === "portrait" ? "onboarding.mirror.confirm" : "onboarding.mirror.next")}
      </button>
    </div>,
  ];

  return (
    <HallScene ref={screen}>
      <HallSequence key={step} lines={lines} actions={actions} columnClass="max-w-2xl" />
    </HallScene>
  );
}
