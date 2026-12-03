// Oui Chef! ingredient matcher v0.2
// Given what a user has, returns recipes they can make now and ones they're close to.

// Things we assume every kitchen has, so users don't have to type them.
// (Narrower than the data's `pantry_staple` flag, which only means "shelf-stable".)
// Cooking oil counts because olive and vegetable oil are interchangeable below.
const ASSUMED_STAPLES = ["salt", "black_pepper", "vegetable_oil"];

// Ingredients that can stand in for each other 1:1 in these recipes.
const INTERCHANGEABLE = [["olive_oil", "vegetable_oil"]];

const DEFAULTS = {
  maxMissing: 2,           // "almost" cutoff, as a weighted score (see weightOf)
  assumeStaples: true,
  allowSwaps: true,
  diet: {},                // { vegetarian, vegan, gluten_free } -> true to require
  excludeAllergens: [],    // e.g. ["milk", "egg"]
};

// A missing seasoning matters less than a missing vegetable.
const weightOf = (ing) => (ing.category === "Seasoning" ? 0.5 : 1);

function normalize(s) {
  return s.toLowerCase().trim().replace(/\s+/g, " ").replace(/[^a-z0-9 \-']/g, "");
}

// Map every name and synonym (plus simple plurals) to an ingredient id.
function buildLookup(ingredients) {
  const map = new Map();
  const add = (k, id) => {
    const n = normalize(k);
    if (!n) return;
    map.set(n, id);
    if (n.endsWith("es")) map.set(n.slice(0, -2), id);
    if (n.endsWith("s")) map.set(n.slice(0, -1), id);
    else { map.set(n + "s", id); map.set(n + "es", id); }
  };
  for (const ing of ingredients) {
    add(ing.id.replace(/_/g, " "), ing.id);
    add(ing.name, ing.id);
    ing.synonyms.forEach((s) => add(s, ing.id));
  }
  return map;
}

// Edit distance, for catching typos like "chiken".
function editDistance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

// Resolve one typed item: exact -> drop leading words ("leftover rice" -> "rice") -> close typo.
function resolve(raw, lookup) {
  const n = normalize(raw);
  if (lookup.has(n)) return { id: lookup.get(n), how: "exact" };
  const words = n.split(" ");
  for (let k = 1; k < words.length; k++) {
    const tail = words.slice(k).join(" ");
    if (lookup.has(tail)) return { id: lookup.get(tail), how: "partial" };
  }
  if (n.length >= 5) {
    let best = null;
    for (const [key, id] of lookup) {
      const dist = editDistance(n, key);
      const limit = n.length >= 9 ? 2 : 1;
      if (dist <= limit && (!best || dist < best.dist)) best = { id, dist };
    }
    if (best) return { id: best.id, how: "typo" };
  }
  return null;
}

// Turn free-text input into ingredient ids; report guesses and anything we didn't recognize.
// `guessed` lets the UI ask "Did you mean Chicken thighs?" instead of silently assuming.
function parsePantry(inputs, lookup) {
  const ids = new Set();
  const unrecognized = [];
  const guessed = [];
  for (const raw of inputs) {
    const hit = resolve(raw, lookup);
    if (!hit) { unrecognized.push(raw); continue; }
    ids.add(hit.id);
    if (hit.how !== "exact") guessed.push({ typed: raw, matched: hit.id, how: hit.how });
  }
  return { ids, unrecognized, guessed };
}

function haveIt(id, pantry) {
  if (pantry.has(id)) return true;
  const group = INTERCHANGEABLE.find((g) => g.includes(id));
  return !!group && group.some((alt) => pantry.has(alt));
}

function passesFilters(recipe, opts) {
  const t = recipe.derived_tags;
  for (const [k, required] of Object.entries(opts.diet)) {
    if (required && !t[k]) return false;
  }
  return !opts.excludeAllergens.some((a) => t.allergens.includes(a));
}

// A substitute is only offered if it doesn't break the user's diet or allergy filters.
function swapAllowed(sub, opts) {
  if (opts.excludeAllergens.some((a) => sub.allergens.includes(a))) return false;
  if (opts.diet.vegan && sub.animal_product) return false;
  if (opts.diet.vegetarian && sub.animal_product === "meat") return false;
  if (opts.diet.gluten_free && sub.contains_gluten) return false;
  return true;
}

function matchRecipes(seed, userInputs, options = {}) {
  const opts = { ...DEFAULTS, ...options, diet: { ...DEFAULTS.diet, ...(options.diet || {}) } };
  const lookup = buildLookup(seed.ingredients);
  const ING = Object.fromEntries(seed.ingredients.map((i) => [i.id, i]));
  const name = (id) => ING[id].name;
  const { ids: typed, unrecognized, guessed } = parsePantry(userInputs, lookup);

  const pantry = new Set(typed);
  if (opts.assumeStaples) ASSUMED_STAPLES.forEach((s) => pantry.add(s));

  const subsFor = (id) => (seed.substitutes || []).filter((s) => s.missing === id);

  const canMake = [];
  const almost = [];

  for (const r of seed.recipes) {
    if (!passesFilters(r, opts)) continue;

    const missing = [];   // { id, core }
    const swaps = [];     // { instead, use, how }
    for (const ing of r.ingredients.filter((i) => !i.optional)) {
      const id = ing.ingredient_id;
      if (haveIt(id, pantry)) continue;
      const sub = opts.allowSwaps && !(r.no_swaps || []).includes(id)
        ? subsFor(id).find((s) => haveIt(s.use, pantry) && swapAllowed(ING[s.use], opts))
        : null;
      if (sub) swaps.push({ instead: name(id), use: name(sub.use), how: sub.how });
      else missing.push({ id, core: ing.core });
    }

    // Never suggest a recipe missing its main ingredient.
    if (missing.some((m) => m.core)) continue;

    // Only count what the user actually typed (staples don't count) -> food-waste score.
    const usesCount = new Set(
      r.ingredients.map((i) => i.ingredient_id).filter((id) => haveIt(id, typed))
    ).size + swaps.length;
    if (usesCount === 0) continue;

    const score = missing.reduce((t, m) => t + weightOf(ING[m.id]), 0);
    const result = {
      id: r.id,
      title: r.title,
      missing: missing.map((m) => name(m.id)),
      missingScore: score,
      swaps,
      usesFromPantry: usesCount,
      optionalYouHave: r.ingredients
        .filter((i) => i.optional && haveIt(i.ingredient_id, pantry))
        .map((i) => name(i.ingredient_id)),
      totalMinutes: r.prep_min + r.cook_min,
      verified: r.verification.test_cooked === true,
    };
    if (missing.length === 0) canMake.push(result);
    else if (score <= opts.maxMissing) almost.push(result);
  }

  // Rank: least missing, then fewer swaps, then uses up more of what they have, then quicker.
  const rank = (a, b) =>
    a.missingScore - b.missingScore ||
    a.swaps.length - b.swaps.length ||
    b.usesFromPantry - a.usesFromPantry ||
    a.totalMinutes - b.totalMinutes;
  canMake.sort(rank);
  almost.sort(rank);

  const guesses = guessed.map((g) => ({ ...g, matched: name(g.matched) }));
  return { canMake, almost, unrecognized, guesses };
}

export { matchRecipes, buildLookup, parsePantry, ASSUMED_STAPLES };
