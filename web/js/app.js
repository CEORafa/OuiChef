// Oui Chef! web app. Loads the recipe database, runs the matcher, renders the UI.
import { matchRecipes } from "./matcher.js";
import { GEAR, EQUIPMENT_NEEDS, BASICS } from "./gear.js";
import * as account from "./account.js";
import { recommend, fitsDiet, MEALS } from "./explore.js";
import { renderGate, openGate, closeGate, renderAccountButton } from "./gate.js";

const SEED = await (await fetch("data/recipes.json")).json();

const ING = Object.fromEntries(SEED.ingredients.map((i) => [i.id, i]));
const RECIPES = Object.fromEntries(SEED.recipes.map((r) => [r.id, r]));

const SAMPLES = {
  "Dorm fridge": ["eggs", "bread", "cheddar", "butter", "scallions"],
  "Leftover rice": ["leftover rice", "eggs", "soy sauce", "frozen peas", "carrots", "garlic", "green onions"],
  "Pasta night": ["spaghetti", "olive oil", "garlic", "red pepper flakes", "canned tomatoes", "onion"],
  "No butter": ["eggs", "bread", "mozzarella", "flour", "milk", "baking powder", "sugar"],
  "Chicken + potatoes": ["chicken thighs", "potatoes", "lemon"],
  "Dorm microwave": ["eggs", "milk", "potatoes", "oats", "cheddar", "cocoa", "flour", "sugar", "vanilla", "cinnamon"],
};
const DIETS = [["vegetarian", "Vegetarian"], ["vegan", "Vegan"], ["gluten_free", "Gluten-free"]];
// Time ranges come from the recipe data's quartiles (prep + cook, hands-off time not counted):
// 25% of recipes take 15 min or less, the median is 25 min, and 75% take 30 min or less.
const TIMES = [["quick", "Under 15 min", 0, 14], ["mid", "15–30 min", 15, 30], ["long", "Over 30 min", 31, Infinity]];
SEED.recipes.forEach((r) => r.equipment.forEach((e) => {
  if (!EQUIPMENT_NEEDS[e.toLowerCase()] && !BASICS.includes(e.toLowerCase())) console.warn("Unmapped equipment:", e, "in", r.title);
}));
// True when the only cooking gear picked is gear no recipe uses yet, so the empty state can say so.
// Gear nobody's recipe uses yet, so the empty state can say so instead of implying the user did something wrong.
const GEAR_IN_USE = new Set(SEED.recipes.flatMap((r) => r.equipment.flatMap((e) => (EQUIPMENT_NEEDS[e.toLowerCase()] || []).flat())));
function onlyUnusedGear() { return state.gear.length > 0 && state.gear.every((g) => !GEAR_IN_USE.has(g)); }
function gearOK(recipeId) {
  if (!state.gear.length) return true;  // nothing picked yet = no gear filter
  const have = new Set(state.gear);
  // A toaster oven comes with its own small tray, so it covers the pan in recipes that allow a toaster oven.
  if (have.has("toaster_oven") && RECIPES[recipeId].equipment.some((e) => e.toLowerCase() === "oven or toaster oven")) have.add("sheet_pan");
  return RECIPES[recipeId].equipment.every((e) =>
    (EQUIPMENT_NEEDS[e.toLowerCase()] || []).every((anyOf) => anyOf.some((g) => have.has(g))));
}
// Difficulty, 1–5, scored from the recipe data so every rating has a stated reason.
// Start at 1 and add 1 for each: a technique the recipe is flagged "Medium" for (timing, flipping, soft eggs, stir-frying),
// raw meat that must reach a safe temperature, 9+ required ingredients, and juggling two heat sources or two pans/appliances.
// The current 50 recipes are all beginner-level, so they land between 1 and 4; 5 is left for genuinely advanced dishes.
const DIFF_LABELS = ["", "Very easy", "Easy", "Moderate", "Challenging", "Advanced"];
const DIFF = Object.fromEntries(SEED.recipes.map((r) => {
  const groups = new Set();
  r.equipment.forEach((e) => (EQUIPMENT_NEEDS[e.toLowerCase()] || []).forEach((anyOf) => groups.add(anyOf[0])));
  const heat = ["stovetop", "oven", "toaster_oven"].filter((g) => groups.has(g));
  const vessels = ["pot", "skillet", "sheet_pan", "baking_dish", "muffin_pan", "blender"].filter((g) => groups.has(g));
  const n = r.ingredients.filter((i) => !i.optional).length;
  const why = [];
  if (r.difficulty === "Medium") why.push("Needs some technique or timing");
  if (r.equipment.some((e) => e.toLowerCase() === "meat thermometer")) why.push("Raw meat cooked to a safe temperature");
  if (n >= 9) why.push(`${n} ingredients to prep`);
  if (heat.length >= 2 || vessels.length >= 2) why.push(heat.length >= 2 ? "Uses both stovetop and oven" : "Uses two pans or appliances");
  return [r.id, { score: Math.min(5, 1 + why.length), why }];
}));
function diffDots(id) {
  const d = DIFF[id];
  return `<span class="diff" role="img" aria-label="Difficulty ${d.score} out of 5, ${DIFF_LABELS[d.score]}">${"<i class=on></i>".repeat(d.score)}${"<i></i>".repeat(5 - d.score)}<b>${DIFF_LABELS[d.score]}</b></span>`;
}
const ALLERGENS = [["milk", "Dairy"], ["egg", "Eggs"], ["wheat", "Wheat"], ["soy", "Soy"], ["peanut", "Peanuts"],
  ["fish", "Fish"], ["shellfish", "Shellfish"], ["sesame", "Sesame"]];

// Where choices are kept depends on who's using the app:
//   guest   -> this browser tab only (sessionStorage); gone when the tab closes
//   user    -> their account in Supabase (see account.js)
//   no choice yet -> nothing is kept
const guestStore = {
  get(k, d) { try { const v = sessionStorage.getItem("ouichef:" + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { sessionStorage.setItem("ouichef:" + k, JSON.stringify(v)); } catch (e) {} },
  clear() { try { Object.keys(sessionStorage).filter((k) => k.startsWith("ouichef:") && k !== "ouichef:mode").forEach((k) => sessionStorage.removeItem(k)); } catch (e) {} },
};
// The prototype kept choices in localStorage forever. Guests shouldn't be remembered, so clear that out.
try { Object.keys(localStorage).filter((k) => k.startsWith("ouichef:")).forEach((k) => localStorage.removeItem(k)); } catch (e) {}

const DEFAULTS = () => ({ items: SAMPLES["Leftover rice"].slice(), diet: {}, avoid: [], time: null, gear: [], favs: [] });

const state = {
  ...DEFAULTS(),
  tab: "results",
  result: null,
};

function loadGuest() {
  const d = DEFAULTS();
  for (const k of Object.keys(d)) state[k] = guestStore.get(k, d[k]);
}
async function loadUser() {
  const guestFavs = state.favs.slice();
  try {
    const data = await account.loadData();
    const d = DEFAULTS();
    state.items = data.hasPrefs && Array.isArray(data.items) ? data.items : (state.items.length ? state.items : d.items);
    if (data.hasPrefs) Object.assign(state, { diet: data.diet, avoid: data.avoid, time: data.time, gear: data.gear });
    // Keep anything they saved as a guest this visit.
    const extra = guestFavs.filter((id) => !data.favs.includes(id) && RECIPES[id]);
    if (extra.length) await account.mergeSaves(extra);
    state.favs = data.favs.concat(extra).filter((id) => RECIPES[id]);
    guestStore.clear();
  } catch (e) {
    console.warn("Couldn't load your account data:", e.message);
  }
}

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function fmtQty(q) {
  const fr = { 0.125: "1/8", 0.25: "1/4", 0.5: "1/2", 0.75: "3/4" };
  const whole = Math.floor(q), rest = +(q - whole).toFixed(3);
  if (rest === 0) return String(whole);
  return (whole ? whole + " " : "") + (fr[rest] || rest);
}
function fmtAmount(i) {
  const q = fmtQty(i.qty);
  if (i.unit === "whole") return q;
  if (i.unit === "pinch") return i.qty === 1 ? "a pinch" : q + " pinches";
  const plural = i.qty > 1 && ["clove", "slice", "cup"].includes(i.unit) ? i.unit + "s" : i.unit;
  return q + " " + plural;
}

function save() {
  const m = account.mode();
  if (m === "guest") ["items", "diet", "avoid", "time", "gear", "favs"].forEach((k) => guestStore.set(k, state[k]));
  else if (m === "user") account.savePrefs(state);
}

function run() {
  state.result = matchRecipes(SEED, state.items, { diet: state.diet, excludeAllergens: state.avoid });
  const range = TIMES.find((t) => t[0] === state.time);
  state.all = state.result.canMake.concat(state.result.almost);
  const fits = (r) => (!range || (r.totalMinutes >= range[2] && r.totalMinutes <= range[3])) && gearOK(r.id);
  state.result.canMake = state.result.canMake.filter(fits);
  state.result.almost = state.result.almost.filter(fits);
  save();
  renderPantry();
  renderView();
}

function renderPantry() {
  const unknown = new Set(state.result.unrecognized);
  $("chips").innerHTML = state.items.length
    ? state.items.map((t, n) => `<span class="chip ${unknown.has(t) ? "unknown" : ""}">${esc(t)}<button aria-label="Remove ${esc(t)}" data-rm="${n}">×</button></span>`).join("")
    : `<span class="empty-note">Nothing added yet. Add what's in your fridge, or try a sample kitchen.</span>`;
  const g = state.result.guesses.map((x) => `Reading “${esc(x.typed)}” as <b>${esc(x.matched)}</b>.`);
  const u = state.result.unrecognized.length
    ? [`We don't have recipes that use <b>${state.result.unrecognized.map(esc).join(", ")}</b> yet.`] : [];
  $("notices").innerHTML = (g.length ? `<div class="notice info">${g.join("<br>")}</div>` : "") +
    (u.length ? `<div class="notice" style="margin-top:6px">${u.join("")}</div>` : "");
  $("diet").innerHTML = DIETS.map(([k, l]) => `<button class="toggle" aria-pressed="${!!state.diet[k]}" data-diet="${k}">${l}</button>`).join("");
  $("time").innerHTML = TIMES.map(([k, l]) => `<button class="toggle" aria-pressed="${state.time === k}" data-time="${k}">${l}</button>`).join("");
  $("gear").innerHTML = GEAR.map(([k, l]) => `<button class="toggle gear" aria-pressed="${state.gear.includes(k)}" data-gear="${k}">${l}</button>`).join("");
  $("avoid").innerHTML = ALLERGENS.map(([k, l]) => `<button class="toggle avoid" aria-pressed="${state.avoid.includes(k)}" data-avoid="${k}">${l}</button>`).join("");
  $("fav-count").textContent = state.favs.length ? `(${state.favs.length})` : "";
}

function tagsFor(r) {
  const t = RECIPES[r.id].derived_tags, out = [];
  if (t.vegan) out.push("Vegan"); else if (t.vegetarian) out.push("Vegetarian");
  if (t.gluten_free) out.push("Gluten-free");
  return out;
}

const PHOTO_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 8"/></svg>`;
function photo(rec, withFlag) {
  const flag = !withFlag ? "" : rec.verification.test_cooked
    ? `<span class="flag cooked">✓ Test-cooked</span>` : `<span class="flag">Reference-checked</span>`;
  return `<div class="photo" style="background:var(--ph-${esc(rec.meal)}, var(--soft))" role="img" aria-label="Photo coming soon: ${esc(rec.title)}">${PHOTO_ICON}${flag}</div>`;
}
function timeText(r, rec) {
  return `${r.totalMinutes} min${rec.inactive_min ? ` + ${rec.inactive_min >= 60 ? Math.round(rec.inactive_min / 60) + " hr" : rec.inactive_min + " min"} hands-off` : ""}`;
}

function card(r, kind, reason) {
  const rec = RECIPES[r.id];
  const fav = state.favs.includes(r.id);
  const missing = r.missing.length ? `<div class="line-missing">+ Need: ${r.missing.map(esc).join(", ")}</div>` : "";
  const swaps = r.swaps.length ? `<div class="line-swap">⇄ ${r.swaps.map((s) => `${esc(s.use)} for ${esc(s.instead.toLowerCase())}`).join("; ")}</div>` : "";
  const pills = tagsFor(r).map((p) => `<span class="pill">${p}</span>`).join("");
  const heart = `<button class="heart" aria-pressed="${fav}" aria-label="${fav ? "Remove from" : "Save to"} saved recipes" data-fav="${r.id}">${fav ? "♥" : "♡"}</button>`;
  if (kind === "almost") {
    return `<article class="card almost">
      <button class="open" data-open="${r.id}"><div class="body">
        <span class="almost-label">Almost there</span>
        <h3>${esc(r.title)}</h3>
        <div class="meta">${timeText(r, rec)} · ${r.usesFromPantry} of yours</div>
        ${diffDots(r.id)}
        ${missing}${swaps}
        <div class="meta">${rec.verification.test_cooked ? "✓ Test-cooked" : "Reference-checked"}</div>
      </div></button>${heart}
    </article>`;
  }
  return `<article class="card ${kind}">
    <button class="open" data-open="${r.id}">
      ${photo(rec, true)}
      <div class="body">
        ${reason ? `<div class="reason">${esc(reason)}</div>` : ""}
        <h3>${esc(r.title)}</h3>
        <div class="meta">${timeText(r, rec)}${r.usesFromPantry ? ` · ${r.usesFromPantry} of yours` : ""}</div>
        ${diffDots(r.id)}
        ${swaps}${missing}
        ${pills ? `<div class="pills">${pills}</div>` : ""}
      </div>
    </button>${heart}
  </article>`;
}

// Explore shows every recipe, so cards there only use the pantry info when the matcher has it.
function exploreItem(id) {
  const m = state.all.find((r) => r.id === id);
  const rec = RECIPES[id];
  return { id, title: rec.title, totalMinutes: rec.prep_min + rec.cook_min, usesFromPantry: m ? m.usesFromPantry : 0,
    swaps: [], missing: [], verified: rec.verification.test_cooked };
}
function renderExplore() {
  const safe = { diet: state.diet, avoid: state.avoid };
  const pantryUse = Object.fromEntries(state.all.map((r) => [r.id, r.usesFromPantry]));
  const picks = recommend(SEED, { favs: state.favs, pantryUse, ...safe });
  const pool = SEED.recipes.filter((r) => fitsDiet(r, safe));
  const quick = pool.filter((r) => r.prep_min + r.cook_min < 15 && !picks.some((p) => p.id === r.id)).slice(0, 4);
  const meal = state.exploreMeal || "All";
  const browse = pool.filter((r) => meal === "All" || r.meal === meal)
    .sort((a, b) => (b.verification.test_cooked - a.verification.test_cooked) || a.title.localeCompare(b.title));
  const filtered = Object.values(state.diet).some(Boolean) || state.avoid.length;
  const grid = (list) => `<div class="grid">${list.join("")}</div>`;
  const mealCount = (m) => pool.filter((r) => m === "All" || r.meal === m).length;
  $("view").innerHTML = `
    <div><div class="section-head"><h2>You may like</h2><span class="count">${state.favs.length ? "based on what you saved" : "save a few recipes to sharpen these"}</span></div>
      ${picks.length ? grid(picks.map((p) => card(exploreItem(p.id), "ready", p.reason))) : `<div class="none">Nothing new fits your diet and allergen settings yet.</div>`}</div>
    ${quick.length ? `<div><div class="section-head"><h2>Quick wins</h2><span class="count">under 15 min</span></div>
      ${grid(quick.map((r) => card(exploreItem(r.id), "ready")))}</div>` : ""}
    <div><div class="section-head"><h2>Browse all</h2><span class="count">${browse.length} ${browse.length === 1 ? "recipe" : "recipes"}</span></div>
      <div class="toggles meal-chips" role="group" aria-label="Meal">${["All", ...MEALS].filter((m) => mealCount(m)).map((m) =>
        `<button class="toggle" data-meal="${m}" aria-pressed="${m === meal}">${m === "Side" ? "Sides" : m === "Dessert" ? "Desserts" : m} <span class="n">${mealCount(m)}</span></button>`).join("")}</div>
      ${browse.length ? grid(browse.map((r) => card(exploreItem(r.id), "ready"))) : `<div class="none">No ${meal.toLowerCase()} recipes fit your settings.</div>`}</div>
    ${filtered ? `<p class="explore-note">Only showing recipes that fit your diet and allergen settings.</p>` : ""}`;
}

function renderView() {
  $("tab-results").setAttribute("aria-selected", state.tab === "results");
  $("tab-explore").setAttribute("aria-selected", state.tab === "explore");
  $("tab-favs").setAttribute("aria-selected", state.tab === "favs");
  const { canMake, almost } = state.result;
  $("ready-count").textContent = canMake.length; $("ready-count").hidden = !canMake.length;
  $("hero").innerHTML = state.tab === "favs" ? "Your<br><em>saved recipes.</em>"
    : state.tab === "explore" ? "Find your<br><em>next favorite.</em>"
    : canMake.length ? "Dinner's<br><em>already here.</em>"
    : almost.length ? "You're<br><em>almost there.</em>" : "What's in<br><em>your kitchen?</em>";
  if (state.tab === "explore") return renderExplore();
  if (state.tab === "favs") {
    const all = Object.fromEntries(state.all.map((r) => [r.id, r]));
    const list = state.favs.map((id) => all[id] || placeholder(id));
    $("view").innerHTML = `<div><div class="section-head"><h2>Saved recipes</h2><span class="count">${list.length}</span></div>
      ${list.length ? `<div class="grid">${list.map((r) => card(r, r.missing.length ? "almost" : "ready")).join("")}</div>`
        : `<div class="none">Tap the heart on a recipe to save it here.</div>`}</div>`;
    return;
  }
  $("view").innerHTML = `
    <div><div class="section-head"><h2>Make it now</h2><span class="count">${canMake.length} ${canMake.length === 1 ? "recipe" : "recipes"}</span></div>
      ${canMake.length ? `<div class="grid">${canMake.map((r) => card(r, "ready")).join("")}</div>`
        : `<div class="none">${state.time || state.gear.length ? `Nothing fits your time and gear filters yet.${onlyUnusedGear() ? " None of our recipes use that gear yet." : ""} Loosen a filter, or` : "Nothing you can make with exactly this yet. Check “Almost there” or"} add a few more items.</div>`}</div>
    <div><div class="section-head"><h2>Almost there</h2><span class="count">missing 1 or 2 things</span></div>
      ${almost.length ? `<div class="grid">${almost.map((r) => card(r, "almost")).join("")}</div>`
        : `<div class="none">No near-misses${state.time || state.gear.length ? " with these filters" : ""} right now.</div>`}</div>`;
}

// A saved recipe that no longer matches the pantry still shows, with everything listed as needed.
function placeholder(id) {
  const rec = RECIPES[id];
  return { id, title: rec.title, totalMinutes: rec.prep_min + rec.cook_min, usesFromPantry: 0, swaps: [],
    missing: rec.ingredients.filter((i) => !i.optional).map((i) => ING[i.ingredient_id].name) };
}

function openRecipe(id) {
  const rec = RECIPES[id];
  const r = state.all.find((x) => x.id === id) || placeholder(id);
  const missing = new Set(r.missing);
  const swapBy = Object.fromEntries(r.swaps.map((s) => [s.instead, s]));
  const items = rec.ingredients.map((i) => {
    const n = ING[i.ingredient_id].name;
    const amt = fmtAmount(i);
    const prep = [i.prep, i.optional ? "optional" : ""].filter(Boolean).join(", ");
    let cls = "have", mark = "✓", extra = "";
    if (swapBy[n]) { cls = "swapi"; mark = "⇄"; extra = `<small class="how">Use ${esc(swapBy[n].use.toLowerCase())}: ${esc(swapBy[n].how)}</small>`; }
    else if (missing.has(n)) { cls = "miss"; mark = "+"; extra = `<small>You'll need this</small>`; }
    else if (i.optional) { cls = ""; mark = "·"; }
    const cf = ING[i.ingredient_id].certified_form;
    if (cf && !(i.prep || "").toLowerCase().includes(cf.label)) extra += `<small class="how">Gluten-free? Use ${esc(cf.label)} ${esc(n.toLowerCase())}.</small>`;
    return `<li class="${cls}"><span class="mark" aria-hidden="true">${mark}</span><span>${esc(amt)} ${esc(n.toLowerCase())}${prep ? `, <span style="color:var(--muted)">${esc(prep)}</span>` : ""}${extra}</span></li>`;
  }).join("");
  const fav = state.favs.includes(id);
  $("sheet").innerHTML = `
    <button class="btn ghost close" id="close">Close</button>
    ${photo(rec, true)}
    <div>
      <h2 id="sheet-title">${esc(rec.title)}</h2>
      <div class="meta" style="margin-top:6px">Prep ${rec.prep_min} min · Cook ${rec.cook_min} min${rec.inactive_min ? ` · Hands-off ${rec.inactive_min} min` : ""} · Serves ${rec.servings} · ${esc(rec.equipment.join(", "))}</div>
    </div>
    <div class="diff-box">${diffDots(id)}<span class="diff-why">${DIFF[id].why.length ? DIFF[id].why.join(" · ") : "Few ingredients, one pan, simple steps"}</span></div>
    <div class="pills">${tagsFor(r).map((p) => `<span class="pill">${p}</span>`).join("")}
      ${rec.derived_tags.allergens.length ? `<span class="pill">Contains: ${rec.derived_tags.allergens.join(", ")}</span>` : ""}</div>
    <button class="btn ${fav ? "ghost" : ""}" data-fav="${id}" style="justify-self:start">${fav ? "♥ Saved" : "♡ Save recipe"}</button>
    <div><h3>Ingredients</h3><ul class="ing-list">${items}</ul></div>
    <div><h3>Steps</h3><ol class="steps">${rec.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol></div>
    ${rec.safety_note ? `<div class="safety"><b>Food safety:</b> ${esc(rec.safety_note)}</div>` : ""}
    <div><h3>Checked against</h3><ul class="refs">${rec.references.map((x) =>
      `<li><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.source)}</a> <span>· ${esc(x.method_match)}</span></li>`).join("")}</ul></div>
    <div class="status">${rec.verification.test_cooked ? "Verified and test-cooked." : "Verified: reference-checked against the published versions above, not test-cooked yet."}</div>`;
  $("sheet").classList.add("on"); $("scrim").classList.add("on");
  $("close").focus();
}
function closeRecipe() { $("sheet").classList.remove("on"); $("scrim").classList.remove("on"); }

function toggleFav(id) {
  const on = !state.favs.includes(id);
  state.favs = on ? state.favs.concat(id) : state.favs.filter((x) => x !== id);
  account.setSaved(id, on);
  run();
  if ($("sheet").classList.contains("on")) openRecipe(id);
}

// --- wiring
$("ing-names").innerHTML = SEED.ingredients.map((i) => `<option value="${esc(i.name)}"></option>`).join("");
$("samples").innerHTML = Object.keys(SAMPLES).map((k) => `<button data-sample="${esc(k)}">${esc(k)}</button>`).join("");

$("add-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const parts = $("ing-input").value.split(",").map((s) => s.trim()).filter(Boolean);
  const lower = state.items.map((s) => s.toLowerCase());
  parts.forEach((p) => { if (!lower.includes(p.toLowerCase())) state.items.push(p); });
  $("ing-input").value = "";
  run();
});
document.addEventListener("click", (e) => {
  const t = e.target.closest("button");
  if (!t) { if (e.target.id === "scrim") closeRecipe(); return; }
  if (t.dataset.rm) { state.items.splice(+t.dataset.rm, 1); run(); }
  else if (t.dataset.sample) { state.items = SAMPLES[t.dataset.sample].slice(); state.tab = "results"; run(); }
  else if (t.dataset.diet) { state.diet[t.dataset.diet] = !state.diet[t.dataset.diet]; run(); }
  else if (t.dataset.time) { state.time = state.time === t.dataset.time ? null : t.dataset.time; run(); }
  else if (t.dataset.gear) { const g = t.dataset.gear; state.gear = state.gear.includes(g) ? state.gear.filter((x) => x !== g) : state.gear.concat(g); run(); }
  else if (t.dataset.avoid) { const a = t.dataset.avoid; state.avoid = state.avoid.includes(a) ? state.avoid.filter((x) => x !== a) : state.avoid.concat(a); run(); }
  else if (t.dataset.fav) { toggleFav(t.dataset.fav); }
  else if (t.dataset.open) { openRecipe(t.dataset.open); }
  else if (t.id === "close") { closeRecipe(); }
  else if (t.id === "tab-results") { state.tab = "results"; renderView(); }
  else if (t.id === "tab-favs") { state.tab = "favs"; renderView(); }
  else if (t.id === "tab-explore") { state.tab = "explore"; renderView(); }
  else if (t.dataset.meal) { state.exploreMeal = t.dataset.meal; renderView(); }
  else if (t.id === "acct") { openGate(account.mode() === "user" ? "account" : "welcome"); }
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeRecipe(); });

try { $("proto-count").textContent = `Beta · ${SEED.recipes.length} recipes`; } catch (e) {}

// --- accounts
let loadedUid = null;
async function applyMode() {
  const m = account.mode();
  loadedUid = account.user()?.id || null;
  if (m === "user") await loadUser();
  else if (m === "guest") loadGuest();
  renderAccountButton();
  run();
}

renderGate.hooks = {
  // Called by the gate after someone picks guest, logs in, or logs out.
  async changed() { await applyMode(); },
  resetLocal() { Object.assign(state, DEFAULTS()); guestStore.clear(); },
};

await account.init();
await applyMode();
if (!account.mode()) openGate("welcome");
account.onChange(async (event) => {
  if (event === "PASSWORD_RECOVERY") openGate("newpass");
  // SIGNED_IN also fires when a tab regains focus; only reload when it's a different person.
  else if (event === "SIGNED_IN" && account.user()?.id !== loadedUid) { closeGate(); await applyMode(); }
});

// Installable app: register the service worker (skipped on localhost so development always sees fresh files).
if ("serviceWorker" in navigator && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
  navigator.serviceWorker.register("sw.js").catch((e) => console.warn("Service worker not registered:", e.message));
}
