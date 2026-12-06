import assert from "node:assert/strict";
import test from "node:test";
import { buildCharacters } from "../src/game/characters.ts";
import { buildSystemPrompt } from "../src/game/prompt.ts";
import { formatCombatAction } from "../src/game/combatLog.ts";
import i18n from "../src/i18n.ts";
import { ARC_TEMPLATES, createArcFromTemplate, parseArcVariation } from "../src/game/arcs.ts";
import { describeCombatants, findCombatantIndex } from "../src/game/combatReferences.ts";
import { parseDMResponse } from "../src/game/parser.ts";

test("every arc has an English and a Russian fallback", () => {
  for (const template of ARC_TEMPLATES) {
    const en = createArcFromTemplate(template, "en");
    const ru = createArcFromTemplate(template, "ru");
    for (const key of ["goal", "antagonist", "setting", "midBossName"] as const) {
      assert.doesNotMatch(en[key], /\p{Script=Cyrillic}/u);
      assert.doesNotMatch(ru[key], /\p{Script=Latin}/u);
      assert.notEqual(en[key], ru[key]);
    }
    assert.equal(en.templateId, ru.templateId);
  }
});

test("mixed-language arc generation keeps the localized fallback for invalid fields", () => {
  const raw = JSON.stringify({
    goal: "Остановить культ",
    antagonist: "Veliar",
    setting: "Башня Grey Shore",
    midBossName: "Ноктис",
  });
  assert.deepEqual(parseArcVariation(raw, "ru"), {
    goal: "Остановить культ",
    antagonist: undefined,
    setting: undefined,
    midBossName: "Ноктис",
  });
  assert.equal(parseArcVariation(raw, "en")?.antagonist, "Veliar");
  assert.equal(parseArcVariation("{not JSON}", "ru"), null);
});

test("combat tags resolve independently of language and preserve slots after a defeat", () => {
  const enemies = [{ name: "Bandit", hp: 0 }, { name: "Bandit", hp: 9 }];
  const allies = [{ name: "Смотритель", hp: 6 }];
  assert.deepEqual(describeCombatants(enemies, "enemy"), ["enemy-2 = Bandit (HP: 9)"]);
  const reply = parseDMResponse(
    "Бандит отступает.\n[ENEMY_DAMAGE: enemy-2, 4]\n[ENEMY_ATTACK: enemy-2]\n[ALLY_DAMAGE: ally-1, 2]",
  );
  assert.equal(reply.narrative, "Бандит отступает.");
  assert.equal(findCombatantIndex(enemies, "enemy", reply.enemyDamages[0].name), 1);
  assert.equal(findCombatantIndex(enemies, "enemy", reply.enemyAttacks[0]), 1);
  assert.equal(findCombatantIndex(allies, "ally", reply.allyDamages[0].name), 0);
  assert.equal(findCombatantIndex(enemies, "enemy", "enemy-1"), -1);
  assert.equal(findCombatantIndex(enemies, "enemy", "enemy-3"), -1);
  assert.equal(findCombatantIndex(enemies, "enemy", "BANDIT"), 1);
});

test("Russian check names map to the same stats as English names", () => {
  for (const [ru, en, stat] of [
    ["Мудрость", "Wisdom", "wis"],
    ["Телосложение", "Constitution", "con"],
    ["Харизма", "Charisma", "cha"],
  ]) {
    const check = { stat, dc: 12 };
    assert.deepEqual(parseDMResponse(`[ROLL: ${ru}, DC=12]`).rollRequest, check);
    assert.deepEqual(parseDMResponse(`[ROLL: ${en}, DC=12]`).rollRequest, check);
  }
});


test("the DM receives the localized people and chosen address alongside the hero's own name", () => {
  const character = buildCharacters(key => key)[0];
  const sampleName = 'Runa "The Bold"';
  for (const [language, people, pronouns] of [
    ["ru", "Дварф", "Они"],
    ["en", "Dwarf", "They / Them"],
  ] as const) {
    const prompt = buildSystemPrompt(character, character.hp, character.startItems, [], null, language,
      null, 0, character.ac, 0, undefined, { name: sampleName, people: "dwarf", address: "other" });
    assert.ok(prompt.includes(JSON.stringify({ name: sampleName, people, pronouns })));
  }
});

test("a successful bypass remains part of the Master's context in the finale", () => {
  const mage = buildCharacters(key => key).find(hero => hero.id === "mage")!;
  const template = ARC_TEMPLATES.find(arc => arc.id === "mage-rogue-wizard")!;
  for (const phase of [4, 5] as const) {
    const arc = { ...createArcFromTemplate(template, "ru"), phase, midBossBypassed: true };
    const prompt = buildSystemPrompt(mage, mage.hp, mage.startItems, [], null, "ru", arc);
    assert.ok(prompt.includes(`The hero bypassed "${arc.midBossName}" without defeating them.`));
    assert.match(prompt, /They survived, and the hero earned no loot/);
    assert.match(prompt, /HP:28, AC:15, ATK:\+3, DMG:d8\+2, WIS:\+0/);
  }
});

test("old combat commands render as Russian journal text", () => {
  const t = i18n.getFixedT("ru");
  assert.equal(formatCombatAction("[Attack: Посох, target: enemy-1 — d20(6)+mod(4)+prof(2)=12 vs AC15 MISS]", t),
    "Посох · d20 (6) + 4 + 2 = 12 против КД 15 · МИМО");
  assert.match(formatCombatAction("[Attack: Огненный болт, target: enemy-1 — d20(17)+mod(4)+prof(2)=23 vs AC13 HIT → Damage to enemy: 12]", t),
    /против КД 13 · ПОПАЛ · 12 урона/);
  assert.match(formatCombatAction("[Attack: Посох — d20(20) CRIT vs AC15 → Damage to enemy: 8. Describe the strike and write [ENEMY_DAMAGE: Name, 8].]", t),
    /КД 15.*8 урона/);
  assert.match(formatCombatAction("[Attack: Посох — d20(1) AUTO-MISS vs AC15]", t), /КД 15/);
});
