# Oui Chef!

Tell it what's in your kitchen and it shows the recipes you can make right now, plus the ones you're one or two ingredients away from. Built to cut household food waste.

**Status:** early build. A web app first, then an installable phone app (PWA).

## What it does today

- **Pantry matching.** Type what you have. It understands synonyms ("scallions" = green onions), partial phrases ("leftover rice") and small typos ("chiken thighs").
- **Make it now / Almost there.** Recipes are ranked by how little is missing, then by how much of your food they use up, then by speed. It never suggests a dish that's missing its main ingredient.
- **Swaps.** If you're out of something but have a listed substitute (oil for butter, yogurt for mayo), the recipe still counts and shows you how to make the swap.
- **Filters:** vegetarian, vegan, gluten-free, allergens to avoid, time (under 15 / 15–30 / over 30 min), and the kitchen gear you have.
- **Difficulty from 1 to 5**, scored from the recipe data with a stated reason.
- **Accounts or guest.** Sign up with email to keep saved recipes, pantry and filters on any device. Guests can use everything, but nothing is kept after the tab closes.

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

## Accounts (Supabase)

Sign-in and saved data use [Supabase](https://supabase.com). The app only ever holds the **publishable** key (`web/js/config.js`); row-level security rules decide what each user can read and write. The secret key never goes in this repo.

One-time setup, in the Supabase dashboard:

1. **SQL Editor → New query**: paste `supabase/schema.sql` and click **Run**.
2. **Authentication → Sign In / Providers → Email**: leave it on, with **Confirm email** turned on.
3. **Authentication → URL Configuration**: set **Site URL** to where the app runs, and add the same address followed by `**` under **Redirect URLs** (for local testing, `http://localhost:8000` and `http://localhost:8000/**`).

What's stored per user: `preferences` (pantry, diet, allergens, time, gear) and `saved_recipes`. Users can delete their account in the app (Account → Delete account), which removes all of it.

## Project layout

```
web/
  index.html          page markup
  styles.css          design tokens + styles (direction D: white + green, orange highlight)
  js/app.js           UI
  js/matcher.js       ingredient matcher (shared by the app and the tests)
  js/gear.js          kitchen-gear mapping (shared by the app and the checks)
  js/account.js       sign up / log in / log out / reset / delete, and syncing to Supabase
  js/gate.js          welcome, log-in, sign-up and account screens
  js/config.js        public Supabase config (publishable key only)
  vendor/supabase.js  Supabase client library (v2.120.0), bundled so there's no CDN dependency
  privacy.html        privacy policy (draft)
  terms.html          terms of use (draft)
  data/recipes.json   recipe + ingredient database
supabase/
  schema.sql          tables, row-level security, delete-my-account function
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

- Sign in with Google
- Explore tab ("You may like")
- More recipes, starting with microwave and air-fryer dishes
- Installable app (PWA), then app-store versions
