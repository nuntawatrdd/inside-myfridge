import "server-only";
import { createClient } from "@supabase/supabase-js";

// Server-side client with the service role key. Importing this file from a
// Client Component fails the build ("server-only"), so the key never ships to the browser.
export const db = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false } },
);
