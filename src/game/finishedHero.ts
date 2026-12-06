import type { GameSave } from "@/auth/AuthContext";
import type { HeroAddress } from "./heroIdentity";

export type FinishedHero = {
  id: string;
  name: string;
  classId: string;
  address: HeroAddress | null;
  gameState: GameSave["game_state"];
};

const key = "tsl.hall.pending-hero";
const maxAge = 60 * 60 * 1000;

export function readPendingHero(): FinishedHero | null {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const { hero, expires } = JSON.parse(raw);
    if (typeof expires === "number" && expires > Date.now() && typeof hero?.id === "string"
      && typeof hero.name === "string" && typeof hero.classId === "string" && hero.gameState?.character) return hero;
    sessionStorage.removeItem(key);
  } catch {
    // An unavailable or malformed draft cannot be restored.
  }
  return null;
}

export function stagePendingHero(hero: FinishedHero) {
  sessionStorage.setItem(key, JSON.stringify({ hero, expires: Date.now() + maxAge }));
}

export function clearPendingHero() {
  try { sessionStorage.removeItem(key); } catch { /* Storage may be disabled. */ }
}
