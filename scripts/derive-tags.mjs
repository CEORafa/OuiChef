// Fill in each recipe's derived_tags and optional_ingredients_add_allergens from the ingredient table.
// Run after adding or editing recipes: node scripts/derive-tags.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { deriveTags } from "./lib/tags.mjs";

const DATA = fileURLToPath(new URL("../web/data/recipes.json", import.meta.url));
const seed = JSON.parse(readFileSync(DATA, "utf8"));
const ING = Object.fromEntries(seed.ingredients.map((i) => [i.id, i]));
let changed = 0;
for (const r of seed.recipes) {
  const d = deriveTags(r, ING);
  const tags = { allergens: d.allergens, vegetarian: d.vegetarian, vegan: d.vegan, gluten_free: d.gluten_free };
  if (JSON.stringify(tags) !== JSON.stringify(r.derived_tags) || JSON.stringify(d.optional_adds) !== JSON.stringify(r.optional_ingredients_add_allergens)) changed++;
  r.derived_tags = tags;
  r.optional_ingredients_add_allergens = d.optional_adds;
}
writeFileSync(DATA, JSON.stringify(seed, null, 2) + "\n");
console.log(`Derived tags for ${seed.recipes.length} recipes (${changed} changed).`);
