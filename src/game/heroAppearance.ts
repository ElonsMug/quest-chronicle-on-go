export const heroPeoples = ["human", "dwarf", "elf", "tiefling", "dragonborn"] as const;
export const portraitGenders = ["male", "female"] as const;
export const portraitOptions = [1, 2, 3] as const;

export type HeroPeople = (typeof heroPeoples)[number];
export type PortraitGender = (typeof portraitGenders)[number];
export type PortraitOption = (typeof portraitOptions)[number];

export type HeroAppearance = {
  people: HeroPeople;
  gender: PortraitGender;
  option: PortraitOption;
};

export function readHeroAppearance(value: unknown): HeroAppearance | null {
  if (!value || typeof value !== "object") return null;
  const { people, gender, option } = value as Partial<HeroAppearance>;
  if (
    !people || !heroPeoples.includes(people) ||
    !gender || !portraitGenders.includes(gender) ||
    !option || !portraitOptions.includes(option)
  ) return null;
  return { people, gender, option };
}

export function heroPortrait({ people, gender, option }: HeroAppearance) {
  return `/portraits/${people}-${gender}-${option}.webp`;
}
