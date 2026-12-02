import { REMOTE, supabase } from "@/lib/supabase";

/**
 * A random id for this install of the app (no hardware info). The server uses it to
 * stop accounts on the same device from playing in the same challenge or vouching
 * for each other's results, and to flag devices with several accounts.
 */
const KEY = "tyche:device";

export function deviceId(): string {
  try {
    let id = localStorage.getItem(KEY);
    if (!id) {
      id = "d_" + Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
      localStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    return "";
  }
}

let sentFor: string | null = null;
/** Once per signed-in session. */
export function recordDevice(userId: string) {
  if (!REMOTE || !supabase || sentFor === userId) return;
  sentFor = userId;
  const id = deviceId();
  if (id) void supabase.rpc("record_device", { device_id: id });
}
