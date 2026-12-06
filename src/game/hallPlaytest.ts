import type { TFunction } from "i18next";
import { ARC_TEMPLATES, createArcFromTemplate } from "./arcs";
import { buildCharacters } from "./characters";
import { parseDMResponse } from "./parser";

export type HallPlaytest = "active" | "completed" | "victory" | "defeat";

export function buildHallPlaytest(stage: HallPlaytest, t: TFunction, language: "ru" | "en") {
  const character = buildCharacters(t)[0];
  const arc = createArcFromTemplate(ARC_TEMPLATES[0], language);
  const completed = stage === "completed" || stage === "victory";
  const content = t(stage === "victory" ? "heroSave.sampleVictory" : stage === "defeat" ? "heroSave.sampleDefeat"
    : completed ? "onboarding.lobby.playtest.epilogue" : "onboarding.lobby.playtest.opening");
  return {
    character, hp: stage === "defeat" ? 0 : character.hp, inventory: character.startItems,
    gold: character.startGold + (completed ? 50 : 0),
    heroAddress: "female",
    heroAppearance: { people: "dwarf", gender: "female", option: 1 },
    messages: [{ role: "assistant", content, parsed: parseDMResponse(content) }],
    arc: completed ? {
      ...arc, phase: 5, bossDefeated: true, completed: true,
      ending: { kind: stage === "victory" ? "victory" : "surrender", epilogue: content, rewardGold: 50 },
    } : arc,
  };
}
