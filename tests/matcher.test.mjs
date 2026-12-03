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
