import type { GameSave, Profile } from "./AuthContext";
import { supabase } from "@/integrations/supabase/client";
import type { FinishedHero } from "@/game/finishedHero";

export async function saveFinishedHero(userId: string, hero: FinishedHero) {
  const profileResult = await supabase.from("profiles")
    .upsert({ id: userId, spirit_name: hero.name }, { onConflict: "id", ignoreDuplicates: true });
  if (profileResult.error) throw profileResult.error;

  // A returning account already has one hero slot. A repeated callback with the
  // same ID can reuse the row, while a different hero must never overwrite it.
  const saveResult = await supabase.from("game_saves").upsert({
    user_id: userId,
    class_id: hero.classId,
    gender: hero.address,
    game_state: { ...hero.gameState, heroImportId: hero.id, heroName: hero.name } as never,
  }, { onConflict: "user_id", ignoreDuplicates: true });
  if (saveResult.error) throw saveResult.error;

  const [profile, save] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", userId).single(),
    supabase.from("game_saves").select("*").eq("user_id", userId).single(),
  ]);
  if (profile.error) throw profile.error;
  if (save.error) throw save.error;
  return { profile: profile.data as Profile, save: save.data as GameSave };
}
