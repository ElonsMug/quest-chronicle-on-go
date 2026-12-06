import { Coins } from "lucide-react";
import { useTranslation } from "react-i18next";
import { HeroPortrait } from "@/components/game/HeroPortrait";
import type { HeroAppearance } from "@/game/heroAppearance";
import type { Character } from "@/game/types";

export function AdventureHud({ character, name, appearance, hp, gold, onNameClick }: {
  character: Character;
  name?: string;
  appearance?: HeroAppearance | null;
  hp: number;
  gold: number;
  onNameClick: () => void;
}) {
  const { t } = useTranslation();
  const maxHp = character.maxHp;
  const currentHp = Math.max(0, hp);
  const ratio = maxHp > 0 ? Math.min(1, currentHp / maxHp) : 0;
  const barColor = ratio > 0.5 ? "bg-green-400" : ratio > 0.25 ? "bg-amber-400" : "bg-red-400";
  const label = name ? `${name} · ${character.name}` : character.name;

  return (
    <section aria-label={t("hud.heroStatus")}
      className="col-start-2 row-span-2 row-start-1 grid w-[min(49vw,15rem)] max-w-full grid-cols-[2rem_minmax(0,1fr)] items-center gap-1.5 rounded-xl border border-stone-700/70 bg-stone-900 px-2 py-1.5 justify-self-end sm:col-start-3 sm:w-60 sm:grid-cols-[2.625rem_minmax(0,1fr)] sm:gap-2.5">
      {appearance ? (
        <HeroPortrait appearance={appearance} alt={t("onboarding.mirror.heroPortrait", { name: name ?? character.name })}
          className="aspect-square rounded-md border border-amber-900/70" />
      ) : (
        <span aria-hidden="true" className="grid aspect-square place-items-center rounded-md border border-amber-900/70 bg-stone-950 text-base sm:text-xl">
          {character.emoji}
        </span>
      )}
      <div className="min-w-0">
        <button type="button" onClick={onNameClick} title={label}
          className="block max-w-full truncate text-left text-xs font-bold text-amber-100 focus-visible:outline-amber-400 sm:text-sm">
          {label}
        </button>
        <div className="flex flex-wrap items-center justify-between gap-x-1.5 text-xs leading-tight tabular-nums sm:gap-x-2">
          <span className="whitespace-nowrap text-stone-200">
            {t("hud.healthShort")} <strong className="text-amber-50">{currentHp}<span className="text-stone-400"> / {maxHp}</span></strong>
          </span>
          <span className="inline-flex items-center gap-1 whitespace-nowrap text-amber-300" title={t("inventory.wallet")}>
            <Coins aria-hidden="true" className="size-3 shrink-0" />
            {t("hud.gold", { amount: gold })}
          </span>
        </div>
        <div role="progressbar" aria-label={t("hud.health")} aria-valuemin={0} aria-valuemax={maxHp}
          aria-valuenow={Math.min(currentHp, maxHp)} aria-valuetext={t("hud.healthValue", { current: currentHp, max: maxHp })}
          className="mt-1 h-1.5 overflow-hidden rounded-full bg-stone-700">
          <div className={`h-full rounded-full motion-safe:transition-[width,background-color] ${barColor}`}
            style={{ width: `${ratio * 100}%` }} />
        </div>
      </div>
    </section>
  );
}
