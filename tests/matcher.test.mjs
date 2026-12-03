// Matcher tests: sample fridges from the build log (Steps 4, 5, 9, 17). Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { matchRecipes } from "../web/js/matcher.js";

const seed = JSON.parse(readFileSync(new URL("../web/data/recipes.json", import.meta.url), "utf8"));
const run = (items, opts) => matchRecipes(seed, items, opts);
const ids = (list) => list.map((r) => r.id);
const all = (res) => [...ids(res.canMake), ...ids(res.almost)];

test("never suggests a pasta dish without pasta", () => {
  const res = run(["garlic", "red pepper flakes", "parmesan"]);
  assert.ok(!all(res).includes("spaghetti_aglio_e_olio"));
});

test("chicken + potatoes surfaces sheet-pan chicken as almost (spices only)", () => {
  const res = run(["chicken thighs", "potatoes", "lemon"]);
  assert.ok(ids(res.almost).includes("sheet_pan_chicken_potatoes"));
});

test("no butter: pancakes, eggs and grilled cheese still work via oil", () => {
  const res = run(["eggs", "bread", "mozzarella", "flour", "milk", "baking powder", "sugar"]);
  const now = ids(res.canMake);
  for (const id of ["fluffy_pancakes", "soft_scrambled_eggs", "classic_grilled_cheese"]) {
    assert.ok(now.includes(id), `${id} should be makeable`);
  }
  const eggs = res.canMake.find((r) => r.id === "soft_scrambled_eggs");
  assert.ok(eggs.swaps.some((s) => s.instead === "Butter"));
});

test("synonyms, plurals, partial phrases and typos are understood", () => {
  const res = run(["scallions", "leftover rice", "chiken thighs"]);
  const guessed = res.guesses.map((g) => g.typed);
  assert.ok(guessed.includes("leftover rice"));
  assert.ok(guessed.includes("chiken thighs"));
  assert.equal(res.unrecognized.length, 0);
});

test("unknown items come back unrecognized", () => {
  assert.deepEqual(run(["quinoa", "eggs"]).unrecognized, ["quinoa"]);
});

test("beef + pasta -> spaghetti with meat sauce", () => {
  assert.ok(all(run(["ground beef", "spaghetti", "canned tomatoes", "onion", "garlic"])).includes("spaghetti_meat_sauce"));
});

test("'hamburger meat' + 'smoked paprika' reach beef tacos", () => {
  assert.ok(all(run(["hamburger meat", "smoked paprika", "tortillas", "cheddar", "onion"])).includes("beef_tacos"));
});

test("brown bananas -> banana muffins", () => {
  assert.ok(all(run(["brown bananas", "flour", "eggs", "sugar", "butter", "baking soda", "baking powder"])).includes("banana_muffins"));
});

test("out of mayo -> egg salad with a yogurt swap", () => {
  const res = run(["eggs", "plain yogurt", "bread", "celery"]);
  const egg = [...res.canMake, ...res.almost].find((r) => r.id === "egg_salad_sandwich");
  assert.ok(egg, "egg salad should be suggested");
  assert.ok(egg.swaps.some((s) => s.use === "Plain yogurt"));
});

test("a peanut allergy hides peanut dishes", () => {
  const res = run(["peanut butter", "eggs", "sugar", "spaghetti", "soy sauce"], { excludeAllergens: ["peanut"] });
  assert.ok(!all(res).some((id) => id === "pb_cookies" || id === "peanut_noodles"));
});

test("vegetarian hides broth-based soups", () => {
  const res = run(["chicken broth", "eggs", "green onions", "cornstarch"], { diet: { vegetarian: true } });
  assert.ok(!all(res).includes("egg_drop_soup"));
});

test("gluten-free hides regular oats", () => {
  const res = run(["rolled oats", "milk", "honey", "banana", "cinnamon"], { diet: { gluten_free: true } });
  assert.ok(!all(res).some((id) => ["overnight_oats", "banana_oatmeal", "homemade_granola"].includes(id)));
});

test("vinegar is recognized as white vinegar", () => {
  assert.deepEqual(run(["vinegar"]).unrecognized, []);
});

// --- Step 21 batch
test("dorm microwave kitchen: mug eggs, microwave potato and mug brownie are all makeable", () => {
  const now = ids(run(["eggs", "milk", "potatoes", "oats", "cheddar", "cocoa", "flour", "sugar", "vanilla", "cinnamon"]).canMake);
  for (const id of ["microwave_mug_eggs", "microwave_baked_potato", "mug_brownie", "microwave_oatmeal"]) {
    assert.ok(now.includes(id), `${id} should be makeable`);
  }
});

test("a fish allergy hides tuna, salmon and Worcestershire dishes", () => {
  const res = run(["canned tuna", "salmon", "ground beef", "ketchup", "worcestershire", "mayo", "bread", "garlic", "lemon"], { excludeAllergens: ["fish"] });
  assert.ok(!all(res).some((id) => ["tuna_salad_sandwich", "baked_salmon", "sloppy_joes"].includes(id)));
});

test("a shellfish allergy hides shrimp; sesame hides hummus", () => {
  assert.ok(!all(run(["shrimp", "butter", "garlic", "lemon"], { excludeAllergens: ["shellfish"] })).includes("garlic_butter_shrimp"));
  assert.ok(!all(run(["chickpeas", "tahini", "lemon", "garlic"], { excludeAllergens: ["sesame"] })).includes("classic_hummus"));
});

test("vegan with chickpeas and tomato sauce finds the chickpea curry", () => {
  assert.ok(all(run(["chickpeas", "tomato sauce", "curry powder", "onion", "garlic"], { diet: { vegan: true } })).includes("chickpea_curry"));
});

test("Worcestershire makes sloppy joes non-vegetarian even without the beef counted", () => {
  const seedR = seed.recipes.find((r) => r.id === "sloppy_joes");
  assert.equal(seedR.derived_tags.vegetarian, false);
  assert.ok(seedR.derived_tags.allergens.includes("fish"));
});

test("no lime -> fajitas still work with a lemon swap", () => {
  const res = run(["chicken breast", "bell pepper", "onion", "tortillas", "lemon", "chili powder", "cumin"]);
  const f = [...res.canMake, ...res.almost].find((r) => r.id === "chicken_fajitas");
  assert.ok(f, "fajitas should be suggested");
  assert.ok(f.swaps.some((s) => s.instead === "Lime" && s.use === "Lemon"));
});
