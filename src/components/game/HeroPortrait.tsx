import { heroPortrait, type HeroAppearance, type PortraitGender, type PortraitOption } from "@/game/heroAppearance";

const dwarfFraming: Record<PortraitGender, Partial<Record<PortraitOption, string>>> = {
  male: {
    2: "translate(-13%, -8%) scale(1.25)",
    3: "translate(-1.5%, -6.5%) scale(1.18)",
  },
  female: {
    2: "translate(-12.8%, -4.1%) scale(1.28)",
    3: "translate(-7.5%, -6%) scale(1.15)",
  },
};

export function HeroPortrait({ appearance, alt = "", className = "", imageClassName = "" }: {
  appearance: HeroAppearance;
  alt?: string;
  className?: string;
  imageClassName?: string;
}) {
  const transform = appearance.people === "dwarf" ? dwarfFraming[appearance.gender][appearance.option] : undefined;
  return (
    <span className={`block overflow-hidden ${className}`}>
      <img src={heroPortrait(appearance)} alt={alt} width={256} height={256}
        className={`block h-full w-full origin-top-left object-cover ${imageClassName}`}
        style={transform ? { transform } : undefined} />
    </span>
  );
}
