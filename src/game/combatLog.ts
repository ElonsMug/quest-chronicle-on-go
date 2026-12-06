import type { TFunction } from "i18next";

export function formatCombatAction(content: string, t: TFunction): string {
  const attack = content.match(
    /^\[Attack: (.+?)(?:, target: (?:enemy|ally)-\d+)? — d20\((\d+)\)(?:\+mod\((-?\d+)\)\+prof\((\d+)\)=(-?\d+))? (?:vs AC(\d+) (HIT|MISS)|(?:AUTO-MISS|CRIT) vs AC(\d+))(?: → Damage to enemy: (\d+))?(?:\]|\. Describe the strike )/,
  );
  if (attack) {
    const [, weapon, roll, mod, proficiency, total, regularAc, regularResult, specialAc, damage] = attack;
    const modifier = Number(mod);
    const signedMod = modifier < 0 ? `− ${Math.abs(modifier)}` : `+ ${modifier}`;
    const dice = total ? `d20 (${roll}) ${signedMod} + ${proficiency} = ${total}` : `d20 (${roll})`;
    const outcome = regularResult === "HIT" ? "hit" : regularResult === "MISS" ? "miss"
      : roll === "20" ? "crit" : "autoMiss";
    return [
      t("combat_log.playerAttack", { weapon, dice, ac: regularAc ?? specialAc }),
      t(`combat.${outcome}`),
      damage ? t("combat_log.playerDamage", { damage }) : null,
    ].filter(Boolean).join(" · ");
  }
  if (content === "[Shield cast: +5 AC until next turn]") return t("combat_log.playerShield");
  if (content === "[Dodge: enemy attacks at disadvantage (two rolls, take the lower)]") return t("combat_log.playerDodge");
  const sleep = content.match(/^\[Sleep: pool of (\d+) HP\./);
  if (sleep) return t("combat_log.playerSleep", { pool: sleep[1] });
  return content.startsWith("[") ? content.slice(1).replace(/\]$/, "") : content;
}
