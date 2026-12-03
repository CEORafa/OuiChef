// Accounts: sign up, log in, log out, password reset, delete account, and syncing
// preferences + saved recipes to Supabase. Guests never touch the server.
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./config.js";

const GUEST_FLAG = "ouichef:mode";      // sessionStorage: "guest" while a guest tab is open
let client = null;
let session = null;
const listeners = new Set();

// The Supabase library is loaded from web/vendor/supabase.js. If it fails to load (offline, blocked),
// the app still works in guest mode.
export function available() { return !!client; }

export async function init() {
  try {
    if (!window.supabase) throw new Error("Supabase library not loaded");
    client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });
    const { data } = await client.auth.getSession();
    session = data.session;
    client.auth.onAuthStateChange((event, s) => {
      session = s;
      listeners.forEach((fn) => fn(event, s));
    });
  } catch (e) {
    console.warn("Accounts unavailable, guest mode only:", e.message);
    client = null;
  }
  return mode();
}

// "user" | "guest" | null (hasn't chosen yet)
export function mode() {
  if (session) return "user";
  try { if (sessionStorage.getItem(GUEST_FLAG) === "guest") return "guest"; } catch (e) {}
  return null;
}
export function user() { return session?.user || null; }
export function onChange(fn) { listeners.add(fn); }

export function continueAsGuest() {
  try { sessionStorage.setItem(GUEST_FLAG, "guest"); } catch (e) {}
}
export function leaveGuest() {
  try { sessionStorage.removeItem(GUEST_FLAG); } catch (e) {}
}

const here = () => window.location.origin + window.location.pathname;

// Turn Supabase errors into plain sentences.
function friendly(error) {
  const m = (error?.message || "").toLowerCase();
  if (m.includes("invalid login")) return "That email and password don't match.";
  if (m.includes("already registered")) return "There's already an account with that email. Try logging in.";
  if (m.includes("email not confirmed")) return "Confirm your email first. Check your inbox for the link.";
  if (m.includes("password") && m.includes("characters")) return "Use a password with at least 8 characters.";
  if (m.includes("rate limit") || m.includes("too many")) return "Too many tries. Wait a minute and try again.";
  if (m.includes("failed to fetch") || m.includes("network")) return "Can't reach the server. Check your connection.";
  return error?.message || "Something went wrong. Try again.";
}

export async function signUp(email, password) {
  if (!client) return { error: "Accounts aren't available right now." };
  const { data, error } = await client.auth.signUp({
    email, password,
    options: { emailRedirectTo: here(), data: { confirmed_13_plus: true } },
  });
  if (error) return { error: friendly(error) };
  // With email confirmation on, there's no session until they click the link.
  return { needsConfirm: !data.session };
}

export async function logIn(email, password) {
  if (!client) return { error: "Accounts aren't available right now." };
  const { error } = await client.auth.signInWithPassword({ email, password });
  return error ? { error: friendly(error) } : {};
}

export async function sendReset(email) {
  if (!client) return { error: "Accounts aren't available right now." };
  const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: here() });
  return error ? { error: friendly(error) } : {};
}

export async function setNewPassword(password) {
  const { error } = await client.auth.updateUser({ password });
  return error ? { error: friendly(error) } : {};
}

export async function logOut() {
  leaveGuest();
  if (client) await client.auth.signOut();
}

export async function deleteAccount() {
  const { error } = await client.rpc("delete_my_account");
  if (error) return { error: friendly(error) };
  await client.auth.signOut();
  return {};
}

// --- Data sync ---------------------------------------------------------------

export async function loadData() {
  const uid = user().id;
  const [prefs, saves] = await Promise.all([
    client.from("preferences").select("*").eq("user_id", uid).maybeSingle(),
    client.from("saved_recipes").select("recipe_id, saved_at").eq("user_id", uid).order("saved_at"),
  ]);
  if (prefs.error) throw prefs.error;
  if (saves.error) throw saves.error;
  const p = prefs.data;
  return {
    hasPrefs: !!p,
    items: p?.pantry ?? null,
    diet: p?.diet ?? {},
    avoid: p?.avoid ?? [],
    time: p?.time_range ?? null,
    gear: p?.gear ?? [],
    favs: (saves.data || []).map((r) => r.recipe_id),
  };
}

let prefTimer = null;
// Preferences change often (every chip tap), so writes are batched: one save 800 ms after the last change.
export function savePrefs(state) {
  if (!session) return;
  clearTimeout(prefTimer);
  prefTimer = setTimeout(async () => {
    const { error } = await client.from("preferences").upsert({
      user_id: user().id,
      pantry: state.items, diet: state.diet, avoid: state.avoid,
      time_range: state.time, gear: state.gear, updated_at: new Date().toISOString(),
    });
    if (error) console.warn("Couldn't save preferences:", error.message);
  }, 800);
}

export async function setSaved(recipeId, on) {
  if (!session) return;
  const uid = user().id;
  const { error } = on
    ? await client.from("saved_recipes").upsert({ user_id: uid, recipe_id: recipeId }, { ignoreDuplicates: true })
    : await client.from("saved_recipes").delete().eq("user_id", uid).eq("recipe_id", recipeId);
  if (error) console.warn("Couldn't update saved recipe:", error.message);
}

// After a guest signs in, keep what they saved this visit.
export async function mergeSaves(recipeIds) {
  if (!session || !recipeIds.length) return;
  const uid = user().id;
  await client.from("saved_recipes").upsert(recipeIds.map((id) => ({ user_id: uid, recipe_id: id })), { ignoreDuplicates: true });
}
