// Oui Chef! recipe checks.
// Every recipe must pass all of these to keep its "verified" status. Run: npm run check
// Rules come from the build log (Steps 2-12). Exit code is 1 if anything fails.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { EQUIPMENT_NEEDS, BASICS } from "../web/js/gear.js";

const DATA = fileURLToPath(new URL("../web/data/recipes.json", import.meta.url));
const seed = JSON.parse(readFileSync(DATA, "utf8"));
const ING = Object.fromEntries(seed.ingredients.map((i) => [i.id, i]));

// Ingredients that are safe only in a certified form (Step 11). Flagged by default;
// a recipe lifts the flag only by writing the exact label in that ingredient's prep text.
export const CERTIFIED_FORMS = {
  rolled_oats: { label: "certified gluten-free", lifts: { gluten: true, allergens: [] } },
  soy_sauce: { label: "certified gluten-free", lifts: { gluten: true, allergens: ["wheat"] } },
  chicken_broth: { label: "certified gluten-free", lifts: { gluten: true, allergens: [] } },
};

const MAX_ACTIVE_MIN = 60;
const SAFE_TEMPS = { chicken_thighs: "165 F", chicken_breast: "165 F", ground_beef: "160 F" };
const RICE = ["white_rice"];
const SOFT_EGG_WORDS = /\b(soft|runny|glossy|underset|jammy)\b/i;
const USDA_EGG_NOTE = "USDA advises cooking eggs until the yolk and white are firm";
const SODA_TO_POWDER = 4; // 1 tsp baking soda ~ 4 tsp baking powder in leavening power
const TSP = { tsp: 1, tbsp: 3, pinch: 1 / 16 };

let passed = 0;
const failures = [];
const check = (ok, where, what) => { if (ok) passed++; else failures.push(`${where}: ${what}`); };

// Derive diet and allergen tags from the ingredient table, by rule (Step 2, Step 11).
export function deriveTags(recipe) {
  const allergens = new Set();
  const optionalAdds = new Set();
  let vegetarian = true, vegan = true, glutenFree = true;
  for (const ri of recipe.ingredients) {
    const ing = ING[ri.ingredient_id];
    if (!ing) continue;
    const cert = CERTIFIED_FORMS[ing.id];
    const lifted = cert && (ri.prep || "").toLowerCase().includes(cert.label);
    const ingAllergens = ing.allergens.filter((a) => !(lifted && cert.lifts.allergens.includes(a)));
    const gluten = ing.contains_gluten && !(lifted && cert.lifts.gluten);
    if (ri.optional) { ingAllergens.forEach((a) => optionalAdds.add(a)); continue; }
    ingAllergens.forEach((a) => allergens.add(a));
    if (ing.animal_product === "meat") vegetarian = false;
    if (ing.animal_product) vegan = false;
    if (gluten) glutenFree = false;
  }
  return {
    allergens: [...allergens].sort(),
    optional_adds: [...optionalAdds].filter((a) => !allergens.has(a)).sort(),
    vegetarian, vegan, gluten_free: glutenFree,
  };
}

// --- Data integrity -------------------------------------------------------
const ids = seed.recipes.map((r) => r.id);
check(new Set(ids).size === ids.length, "data", "recipe ids are unique");
const ingIds = seed.ingredients.map((i) => i.id);
check(new Set(ingIds).size === ingIds.length, "data", "ingredient ids are unique");

const termOwner = new Map();
for (const ing of seed.ingredients) {
  for (const term of [ing.name, ...ing.synonyms].map((t) => t.toLowerCase())) {
    const owner = termOwner.get(term);
    check(!owner || owner === ing.id, `ingredient ${ing.id}`, `"${term}" also names ${owner}`);
    termOwner.set(term, ing.id);
  }
}

const used = new Set(seed.recipes.flatMap((r) => r.ingredients.map((i) => i.ingredient_id)));
for (const id of ingIds) check(used.has(id), `ingredient ${id}`, "is used by at least one recipe");

for (const [id, cert] of Object.entries(CERTIFIED_FORMS)) {
  const ing = ING[id];
  check(!!ing, `certified form ${id}`, "ingredient exists");
  if (!ing) continue;
  // Guardrail: an ingredient with a certified form must be flagged by default.
  check(!cert.lifts.gluten || ing.contains_gluten, `certified form ${id}`, "is flagged gluten by default");
  for (const a of cert.lifts.allergens) check(ing.allergens.includes(a), `certified form ${id}`, `is flagged ${a} by default`);
}

for (const s of seed.substitutes) {
  check(!!ING[s.missing] && !!ING[s.use], `substitute ${s.missing} -> ${s.use}`, "both ingredients exist");
  check(!!s.how, `substitute ${s.missing} -> ${s.use}`, "has how-to text");
}

// --- Per recipe -------------------------------------------------------------
for (const r of seed.recipes) {
  const at = `recipe ${r.id}`;
  const stepsText = r.steps.join(" ").toLowerCase();
  const recipeIngIds = r.ingredients.map((i) => i.ingredient_id);

  check(r.title && r.steps.length > 0, at, "has a title and steps");
  check(r.servings > 0, at, "servings is positive");
  check(r.prep_min + r.cook_min <= MAX_ACTIVE_MIN, at, `active time is ${MAX_ACTIVE_MIN} min or less`);
  check((r.inactive_min ?? 0) >= 0, at, "hands-off time is not negative");

  // Ingredients
  for (const ri of r.ingredients) {
    const ing = ING[ri.ingredient_id];
    check(!!ing, at, `ingredient ${ri.ingredient_id} exists in the master list`);
    if (!ing) continue;
    check(ri.qty > 0, at, `${ing.id} quantity is positive`);
    check(!(ri.core && ri.optional), at, `${ing.id} is not both core and optional`);
    // Every ingredient is used in a step: its name, a synonym, or the first or last word of its name
    // ("chicken" for Chicken thighs, "oil" for Olive oil).
    const terms = [ing.name, ...ing.synonyms].map((t) => t.toLowerCase());
    const words = ing.name.toLowerCase().split(" ");
    terms.push(words[0], words[words.length - 1].replace(/s$/, ""));
    check(terms.some((t) => stepsText.includes(t)), at, `${ing.name} is mentioned in a step`);
    // "certified" may only appear on ingredients that have a certified form, with the exact label.
    if (/certified/i.test(ri.prep || "")) {
      const cert = CERTIFIED_FORMS[ing.id];
      check(!!cert && ri.prep.toLowerCase().includes(cert.label), at, `${ing.id} uses a valid certified label`);
    }
  }
  check(new Set(recipeIngIds).size === recipeIngIds.length, at, "lists each ingredient once");
  check(r.ingredients.some((i) => i.core), at, "has at least one core ingredient");
  for (const id of r.no_swaps || []) check(recipeIngIds.includes(id), at, `no-swap ${id} is in the recipe`);

  // Equipment is mapped so the gear filter can read it.
  for (const e of r.equipment) {
    const k = e.toLowerCase();
    check(!!EQUIPMENT_NEEDS[k] || BASICS.includes(k), at, `equipment "${e}" is mapped in gear.js`);
  }

  // Food safety
  for (const [id, temp] of Object.entries(SAFE_TEMPS)) {
    if (recipeIngIds.includes(id)) {
      check((r.safety_note || "").includes(temp), at, `states the USDA safe temperature (${temp}) for ${ING[id].name}`);
      check(r.references.some((x) => /usda|fsis|foodsafety\.gov/i.test(x.url)), at, "links a USDA food-safety source for raw meat");
    }
  }
  if (recipeIngIds.some((id) => RICE.includes(id))) {
    check(/refrigerat/i.test(r.safety_note || ""), at, "includes the cooked-rice storage note");
  }
  if (recipeIngIds.includes("eggs") && SOFT_EGG_WORDS.test(stepsText + " " + r.title)) {
    check((r.safety_note || "").includes(USDA_EGG_NOTE), at, "soft-cooked eggs carry the USDA egg note");
  }

  // Leavening ratio (Step 7, generalized in Step 9)
  const cups = (id) => r.ingredients.filter((i) => i.ingredient_id === id && i.unit === "cup").reduce((t, i) => t + i.qty, 0);
  const tsp = (id) => r.ingredients.filter((i) => i.ingredient_id === id).reduce((t, i) => t + i.qty * (TSP[i.unit] ?? 0), 0);
  const flour = cups("all_purpose_flour");
  if (flour > 0 && (tsp("baking_powder") > 0 || tsp("baking_soda") > 0)) {
    const powderEq = tsp("baking_powder") + SODA_TO_POWDER * tsp("baking_soda");
    check(powderEq / flour >= 1.5, at, "at least 1 1/2 tsp baking-powder equivalent per cup of flour");
    check(tsp("baking_soda") / flour <= 1, at, "no more than 1 tsp baking soda per cup of flour");
  }

  // References
  const urls = r.references.map((x) => x.url);
  const nonSafety = r.references.filter((x) => !/usda|fsis|foodsafety\.gov/i.test(x.url));
  check(nonSafety.length >= 2, at, "checked against at least 2 published versions (USDA links don't count)");
  check(urls.every((u) => u.startsWith("https://")), at, "all reference links are https");
  check(new Set(urls).size === urls.length, at, "each reference link is listed once");

  // Tags match the rule-derived tags
  const d = deriveTags(r);
  const t = r.derived_tags;
  check(JSON.stringify([...t.allergens].sort()) === JSON.stringify(d.allergens), at, `allergens match derived (${d.allergens.join(", ") || "none"})`);
  check(t.vegetarian === d.vegetarian, at, `vegetarian tag matches derived (${d.vegetarian})`);
  check(t.vegan === d.vegan, at, `vegan tag matches derived (${d.vegan})`);
  check(t.gluten_free === d.gluten_free, at, `gluten-free tag matches derived (${d.gluten_free})`);

  // Verification status (Step 12)
  const v = r.verification;
  check(["verified", "draft"].includes(v.status), at, "status is verified or draft");
  if (v.status === "verified") check(v.automated_checks_passed && v.method_cross_referenced, at, "verified recipes passed checks and cross-referencing");
  if (v.test_cooked) check(/^\d{4}-\d{2}-\d{2}$/.test(v.test_cooked_on || ""), at, "test-cooked recipes record the date");
}

const total = passed + failures.length;
if (failures.length) {
  console.log(`${failures.length} of ${total} checks FAILED:`);
  failures.forEach((f) => console.log("  ✗ " + f));
  process.exit(1);
}
const v = seed.recipes.filter((r) => r.verification.status === "verified").length;
const tc = seed.recipes.filter((r) => r.verification.test_cooked).length;
console.log(`All ${total} checks pass. ${seed.recipes.length} recipes (${v} verified, ${tc} test-cooked), ${seed.ingredients.length} ingredients.`);
