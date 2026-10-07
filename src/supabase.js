import { createClient } from "@supabase/supabase-js";

// Cloud sync (and the login screen) is off unless VITE_CLOUD_SYNC=true is set
// in .env. When off, the app saves only in this browser and `supabase` is null.
export const cloudEnabled = import.meta.env.VITE_CLOUD_SYNC === "true";

export const supabase = cloudEnabled
  ? createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY)
  : null;
