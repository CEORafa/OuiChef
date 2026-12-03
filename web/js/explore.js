// Explore: "You may like" recommendations and browsing the whole database.
// Pure functions (no DOM), so the tests can run them directly.

// Ingredients that say nothing about what a dish is like, so they don't count toward similarity.
const NEUTRAL = new Set(["salt", "black_pepper", "olive_oil", "vegetable_oil", "water"]);

// Diet and allergen settings are safety filters: Explore never shows a recipe that breaks them.
export function fitsDiet(recipe, { diet = {}, avoid = [] } = {}) {
  const t = recipe.derived_tags;
  if (diet.vegetarian && !t.vegetarian) return false;
  if (diet.vegan && !t.vegan) return false;
  if (diet.gluten_free && !t.gluten_free) return false;
  return !avoid.some((a) => t.allergens.includes(a));
}

const flavor = (r) => new Set(r.ingredients.filter((i) => !i.optional && !NEUTRAL.has(i.ingredient_id)).map((i) => i.ingredient_id));

function jaccard(a, b) {
  let shared = 0;
  for (const x of a) if (b.has(x)) shared++;
  const union = a.size + b.size - shared;
  return union ? shared / union : 0;
}

/**
 * Recommend recipes the user hasn't saved.
 *  - With saved recipes: the ones most like what they saved (shared ingredients, same meal).
 *  - Without: the ones that use the most of their pantry, then quick, easy, test-cooked dishes.
 * Returns [{ id, reason }], best first.
 */
export function recommend(seed, { favs = [], pantryUse = {}, diet = {}, avoid = [], limit = 6 } = {}) {
  const byId = Object.fromEntries(seed.recipes.map((r) => [r.id, r]));
  const saved = favs.map((id) => byId[id]).filter(Boolean);
  const savedFlavor = saved.map((r) => ({ r, f: flavor(r) }));
  const candidates = seed.recipes.filter((r) => !favs.includes(r.id) && fitsDiet(r, { diet, avoid }));

  const scored = candidates.map((r) => {
    const f = flavor(r);
    let best = null, sim = 0;
    for (const s of savedFlavor) {
      const v = jaccard(f, s.f) + (s.r.meal === r.meal ? 0.15 : 0);
      if (v > sim) { sim = v; best = s.r; }
    }
    const uses = pantryUse[r.id] || 0;
    const minutes = r.prep_min + r.cook_min;
    const score = sim * 10 + uses * 1.5 + (r.verification.test_cooked ? 0.5 : 0) + (minutes <= 20 ? 0.3 : 0);
    let reason;
    if (best && sim >= 0.2) reason = `Because you saved ${best.title}`;
    else if (uses >= 2) reason = `Uses ${uses} things you have`;
    else if (r.verification.test_cooked) reason = "Test-cooked by us";
    else if (minutes <= 15) reason = `Ready in ${minutes} min`;
    else reason = `Try a new ${r.meal.toLowerCase()}`;
    return { id: r.id, reason, score };
  });

  scored.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  // Don't fill the row with near-duplicates of one saved recipe: at most 2 per "because you saved".
  const perReason = {};
  const out = [];
  for (const s of scored) {
    const key = s.reason.startsWith("Because") ? s.reason : null;
    if (key && (perReason[key] = (perReason[key] || 0) + 1) > 2) continue;
    out.push({ id: s.id, reason: s.reason });
    if (out.length === limit) break;
  }
  return out;
}

export const MEALS = ["Breakfast", "Lunch", "Dinner", "Side", "Dessert"];
