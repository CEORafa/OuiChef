// Rule-based diet and allergen tags, shared by check-recipes.mjs and derive-tags.mjs.
// Ingredients that are safe only in a certified form (Step 11). Flagged by default;
// a recipe lifts the flag only by writing the exact label in that ingredient's prep text.
export const CERTIFIED_FORMS = {
  rolled_oats: { label: "certified gluten-free", lifts: { gluten: true, allergens: [] } },
  soy_sauce: { label: "certified gluten-free", lifts: { gluten: true, allergens: ["wheat"] } },
  chicken_broth: { label: "certified gluten-free", lifts: { gluten: true, allergens: [] } },
  vegetable_broth: { label: "certified gluten-free", lifts: { gluten: true, allergens: [] } },
};


// Derive diet and allergen tags from the ingredient table, by rule (Step 2, Step 11).
export function deriveTags(recipe, ING) {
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

