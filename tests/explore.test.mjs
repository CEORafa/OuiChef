// Explore recommendations. Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { recommend, fitsDiet } from "../web/js/explore.js";

const seed = JSON.parse(readFileSync(new URL("../web/data/recipes.json", import.meta.url), "utf8"));
const byId = Object.fromEntries(seed.recipes.map((r) => [r.id, r]));

test("never recommends something already saved", () => {
  const favs = ["egg_fried_rice", "shakshuka"];
  const ids = recommend(seed, { favs, limit: 50 }).map((p) => p.id);
  assert.ok(!ids.some((id) => favs.includes(id)));
});

test("saving fried rice suggests other rice / stir-fry dishes first", () => {
  const picks = recommend(seed, { favs: ["egg_fried_rice"] });
  assert.ok(["chicken_fried_rice", "black_bean_rice_bowl", "tomato_egg_stir_fry"].includes(picks[0].id), picks[0].id);
  assert.match(picks[0].reason, /Because you saved Egg Fried Rice/);
});

test("at most 2 picks per saved recipe, so one save doesn't fill the row", () => {
  const picks = recommend(seed, { favs: ["egg_fried_rice"] });
  assert.ok(picks.filter((p) => p.reason === "Because you saved Egg Fried Rice").length <= 2);
});

test("diet and allergen settings are never broken", () => {
  for (const settings of [{ diet: { vegan: true } }, { diet: { gluten_free: true } }, { avoid: ["egg", "milk"] }, { diet: { vegetarian: true }, avoid: ["peanut"] }]) {
    const picks = recommend(seed, { favs: ["spaghetti_meat_sauce"], ...settings, limit: 50 });
    for (const p of picks) assert.ok(fitsDiet(byId[p.id], settings), `${p.id} breaks ${JSON.stringify(settings)}`);
  }
});

test("with nothing saved, recipes that use the pantry come first", () => {
  const picks = recommend(seed, { pantryUse: { pizza_toast: 4 } });
  assert.equal(picks[0].id, "pizza_toast");
  assert.equal(picks[0].reason, "Uses 4 things you have");
});

test("always returns a full row when enough recipes fit", () => {
  assert.equal(recommend(seed, {}).length, 6);
});
