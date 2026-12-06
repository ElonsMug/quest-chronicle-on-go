import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

let client: ReturnType<typeof createClient<Database>> | undefined;
let signingIn: Promise<void> | undefined;

export async function getGuestDmClient() {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Missing Supabase configuration");

  const guest = client ??= createClient<Database>(url, key, {
    auth: {
      storageKey: "solo-dnd-guest",
      persistSession: false,
      detectSessionInUrl: false,
      autoRefreshToken: true,
    },
  });
  const { data } = await guest.auth.getSession();
  if (!data.session) {
    signingIn ??= guest.auth.signInAnonymously().then(({ error }) => {
      if (error) throw error;
    }).finally(() => {
      signingIn = undefined;
    });
    await signingIn;
  }
  return guest;
}
