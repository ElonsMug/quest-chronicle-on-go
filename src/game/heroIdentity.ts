import type { HeroPeople } from "./heroAppearance";

export type HeroAddress = "male" | "female" | "other";

export type HeroNarrativeIdentity = {
  name: string;
  people?: HeroPeople;
  address?: HeroAddress;
};

export function readHeroAddress(value: unknown): HeroAddress | null {
  return value === "male" || value === "female" || value === "other" ? value : null;
}
