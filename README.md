# Oui Chef!

Tell it what's in your kitchen and it shows the recipes you can make right now, plus the ones you're one or two ingredients away from. Built to cut household food waste.

**Status:** early build. A web app first, then an installable phone app (PWA).

## What it does today

- **Pantry matching.** Type what you have. It understands synonyms ("scallions" = green onions), partial phrases ("leftover rice") and small typos ("chiken thighs").
- **Make it now / Almost there.** Recipes are ranked by how little is missing, then by how much of your food they use up, then by speed. It never suggests a dish that's missing its main ingredient.
- **Swaps.** If you're out of something but have a listed substitute (oil for butter, yogurt for mayo), the recipe still counts and shows you how to make the swap.
- **Filters:** vegetarian, vegan, gluten-free, allergens to avoid, time (under 15 / 15–30 / over 30 min), and the kitchen gear you have.
- **Difficulty from 1 to 5**, scored from the recipe data with a stated reason.
- **Saved recipes** (stored in this browser for now; accounts are next).

## The recipe database

50 recipes, built from 57 master ingredients, in `web/data/recipes.json`.

| Term | Meaning |
|---|---|
| **Verified** | Passed every automated check and was cross-checked against 2–3 published versions, with amounts matched to a named reference. Steps are written in our own words. |
| **Test-cooked** | A person cooked it exactly as written. Tracked separately from verified. 10 of 50 so far. |
| **Draft** | Fails at least one check. Not shown as verified. |

Diet and allergen tags are **derived by rule** from the ingredient table, never guessed per recipe. Ingredients that are safe only in a certified form (oats, soy sauce, chicken broth for gluten) are flagged by default. A recipe lifts the flag only by saying "certified gluten-free" on that ingredient.

Allergen labels come from ingredient data and can't account for specific brands. Always check product labels if you have a food allergy.

## Run it

No build step and no dependencies.

```bash
npm run serve      # then open http://localhost:8000
npm test           # matcher tests + every recipe check
npm run check      # recipe checks only
```

Requires Node 20+ for the tests. Serving uses Python's built-in web server, but any static server works.

## Project layout

```
web/
  index.html          page markup
  styles.css          design tokens + styles (direction D: white + green, orange highlight)
  js/app.js           UI
  js/matcher.js       ingredient matcher (shared by the app and the tests)
  js/gear.js          kitchen-gear mapping (shared by the app and the checks)
  js/config.js        public Supabase config (publishable key only)
  data/recipes.json   recipe + ingredient database
scripts/
  check-recipes.mjs   automated checks every recipe must pass
tests/
  matcher.test.mjs    sample-fridge tests for the matcher
```

## Adding a recipe

1. Add it to `web/data/recipes.json` with `verification.status: "draft"` and `test_cooked: false`.
2. Compare it against at least two published versions, add them to `references`, and match the amounts to one of them. Write the steps in your own words.
3. Run `npm test`. Fix anything that fails.
4. Only then set the status to `verified`. Set `test_cooked: true` only after cooking it as written.

## Roadmap

- Accounts (email / Google) with saved recipes and preferences, plus "continue as guest"
- Explore tab ("You may like")
- More recipes, starting with microwave and air-fryer dishes
- Installable app (PWA), then app-store versions
