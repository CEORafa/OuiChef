"""Recipe batch added Dec 3, 2026 (build log Step 21).

Each recipe was compared with 2-3 published versions. The reference marked
amounts_match=True is the one whose quantities we matched; the others confirm
the method. Steps are written in our own words.

Run once: python3 scripts/batches/2026-12-03.py  (then: node scripts/derive-tags.mjs)
"""
import json
from pathlib import Path

DATA = Path(__file__).resolve().parents[2] / "web/data/recipes.json"
ADDED = "2026-12-03"
FSIS = {"source": "USDA FSIS", "title": "Safe Minimum Internal Temperature Chart",
        "url": "https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/food-safety-basics/safe-temperature-chart",
        "method_match": "Source for the safe minimum internal temperature."}
FSGOV = {"source": "FoodSafety.gov", "title": "Safe Minimum Internal Temperatures",
         "url": "https://www.foodsafety.gov/food-safety-charts/safe-minimum-internal-temperatures",
         "method_match": "Source for fish (145 F) and shrimp (pearly and opaque) doneness."}
CHICKEN_NOTE = "Chicken must reach 165 F (74 C) inside (USDA). Wash hands, boards and knives after touching raw chicken, and keep it away from ready-to-eat food."
BEEF_NOTE = "Ground beef must reach 160 F (71 C) inside (USDA); color alone is not a reliable sign it is done. Wash hands and surfaces after handling raw meat."
RICE_NOTE = "Refrigerate cooked rice within 1-2 hours and eat leftovers within 3-4 days; reheat until steaming hot."
EGG_NOTE = "USDA advises cooking eggs until the yolk and white are firm."

# ---------------------------------------------------------------- ingredients
def ing(id, name, category, unit, synonyms=(), allergens=(), animal=None, gluten=False, staple=False, note=""):
    return {"id": id, "name": name, "category": category, "synonyms": list(synonyms), "default_unit": unit,
            "allergens": list(allergens), "animal_product": animal, "contains_gluten": gluten,
            "pantry_staple": staple, "note": note}

NEW_INGREDIENTS = [
    ing("onion_powder", "Onion powder", "Seasoning", "tsp", ["granulated onion"], staple=True),
    ing("curry_powder", "Curry powder", "Seasoning", "tsp", ["madras curry powder"], staple=True,
        note="A spice blend; heat varies by brand."),
    ing("cocoa_powder", "Cocoa powder", "Baking", "tbsp", ["unsweetened cocoa", "cocoa"], staple=True),
    ing("chocolate_chips", "Chocolate chips", "Baking", "cup", ["semisweet chocolate chips", "chocolate morsels", "chocolate chunks"],
        allergens=["milk", "soy"], animal="animal", staple=True,
        note="Treated as containing milk and soy: most semisweet chips do. Some brands are dairy-free; check the label."),
    ing("tomato_sauce", "Tomato sauce", "Canned & jarred", "oz", ["canned tomato sauce"], staple=True,
        note="Plain canned tomato sauce, not pasta sauce."),
    ing("canned_chickpeas", "Canned chickpeas", "Canned & jarred", "can (15 oz)", ["chickpeas", "garbanzo beans", "garbanzos"], staple=True),
    ing("dried_lentils", "Dried lentils", "Grains & bread", "cup", ["lentils", "brown lentils", "green lentils"], staple=True,
        note="Rinse and pick out any small stones before cooking."),
    ing("vegetable_broth", "Vegetable broth", "Canned & jarred", "cup", ["vegetable stock", "veggie broth"], gluten=True, staple=True,
        note="Treated as containing gluten: some brands add wheat. Use certified gluten-free broth if needed."),
    ing("tahini", "Tahini", "Condiments & sauces", "tbsp", ["sesame paste", "tahina"], allergens=["sesame"], staple=True,
        note="Made from sesame seeds."),
    ing("ketchup", "Ketchup", "Condiments & sauces", "tbsp", ["catsup"], staple=True),
    ing("yellow_mustard", "Yellow mustard", "Condiments & sauces", "tsp", ["mustard", "prepared mustard"], staple=True),
    ing("worcestershire_sauce", "Worcestershire sauce", "Condiments & sauces", "tsp", ["worcestershire"],
        allergens=["fish"], animal="meat", staple=True,
        note="Traditional Worcestershire contains anchovies, so it is not vegetarian. Some brands use malt vinegar (barley); check the label if avoiding gluten."),
    ing("red_wine_vinegar", "Red wine vinegar", "Condiments & sauces", "tbsp", [], staple=True),
    ing("crusty_bread", "Crusty bread", "Grains & bread", "loaf", ["french bread", "baguette", "ciabatta", "italian bread"],
        allergens=["wheat"], gluten=True, note="Some loaves contain milk or egg; check the label."),
    ing("canned_tuna", "Canned tuna", "Canned & jarred", "can (5-6 oz)", ["tuna", "tuna fish", "white tuna"],
        allergens=["fish"], animal="meat", staple=True, note="Already cooked; drain well."),
    ing("shrimp", "Shrimp", "Meat & protein", "lb", ["prawns", "raw shrimp"], allergens=["shellfish"], animal="meat"),
    ing("salmon", "Salmon", "Meat & protein", "lb", ["salmon fillets", "salmon fillet"], allergens=["fish"], animal="meat"),
    ing("cucumber", "Cucumber", "Produce", "whole", ["cucumbers", "english cucumber"]),
    ing("red_onion", "Red onion", "Produce", "whole", ["purple onion"]),
    ing("avocado", "Avocado", "Produce", "whole", ["avocados", "hass avocado"]),
    ing("lime", "Lime", "Produce", "whole", ["limes", "lime juice"]),
    ing("fresh_cilantro", "Fresh cilantro", "Produce", "tbsp", ["cilantro", "coriander leaves"]),
    ing("green_beans", "Green beans", "Produce", "lb", ["string beans", "snap beans"]),
]

# ---------------------------------------------------------------- recipes
def i(id, qty, unit, prep="", optional=False, core=False):
    return {"ingredient_id": id, "qty": qty, "unit": unit, "prep": prep, "optional": optional, "core": core}

def ref(source, title, url, match, amounts=False):
    r = {"source": source, "title": title, "url": url, "method_match": match}
    if amounts:
        r["amounts_match"] = True
    return r

def recipe(id, title, meal, servings, prep, cook, equipment, ingredients, steps, refs,
           safety="", inactive=0, difficulty="Easy", no_swaps=()):
    return {
        "id": id, "title": title, "servings": servings, "prep_min": prep, "cook_min": cook, "inactive_min": inactive,
        "difficulty": difficulty, "meal": meal, "equipment": equipment, "ingredients": ingredients,
        "no_swaps": list(no_swaps), "steps": steps, "safety_note": safety,
        "derived_tags": {}, "optional_ingredients_add_allergens": [], "references": refs,
        "added_on": ADDED,
        "verification": {"status": "verified", "automated_checks_passed": True, "method_cross_referenced": True,
                         "test_cooked": False, "test_cooked_on": None,
                         "note": "Verified = passed automated checks and matched published versions. Test-cooked is tracked separately: true only when a person cooked it as written."},
    }

R = []

# ---- Microwave & air fryer (dorm-friendly)
R.append(recipe("microwave_mug_eggs", "Microwave Mug Scrambled Eggs", "Breakfast", 1, 2, 2,
    ["microwave", "microwave-safe mug"],
    [i("eggs", 2, "whole", core=True), i("milk", 2, "tbsp"), i("cheddar_cheese", 2, "tbsp", "shredded", optional=True),
     i("butter", 1, "tsp", "or cooking spray, for the mug"), i("salt", 1, "pinch"), i("black_pepper", 1, "pinch", optional=True)],
    ["Grease a 12-oz microwave-safe mug with the butter or cooking spray.",
     "Crack the eggs into the mug, add the milk, cheese and salt, and beat with a fork until no streaks of white remain.",
     "Microwave on high for 30 seconds, then stir, pulling the cooked edges into the middle.",
     "Microwave 60 to 80 seconds more, stopping to stir every 20 seconds, until the eggs are puffed and fully set with no liquid left.",
     "Let it stand 30 seconds (the mug is hot), season with pepper and eat."],
    [ref("Incredible Egg (via Tennessee Dept. of Health)", "Microwave Cheese & Pepper Coffee Cup Scramble",
         "https://www.tn.gov/wfhtn/resources/recipes/breakfast/microwave-cheese---pepper-coffee-cup-scramble.html",
         "Amounts match: 2 eggs, 2 tbsp milk, 2 tbsp cheddar in a greased 12-oz mug; 30 seconds, stir, then 70-80 seconds.", amounts=True),
     ref("Cooking Classy", "Microwave Eggs in a Mug", "https://www.cookingclassy.com/wprm_print/29880",
         "Same method: greased mug, short bursts with stirring until just set."),
     ref("Mississippi State University Extension", "How to Make a Microwave Southwest Scramble", "https://extension.msstate.edu/node/36967",
         "Same 30-second start, stir, then 70-80 seconds until puffed and set.")],
    safety=EGG_NOTE + " Microwaves heat unevenly, so stir as directed and cook until no liquid egg remains."))

R.append(recipe("microwave_baked_potato", "Microwave Baked Potato", "Side", 1, 2, 8,
    ["microwave", "microwave-safe plate"],
    [i("potato", 0.5, "lb", "1 medium russet (8-10 oz)", core=True), i("olive_oil", 0.5, "tsp"), i("salt", 0.25, "tsp"),
     i("black_pepper", 1, "pinch"), i("butter", 1, "tbsp", "for serving", optional=True),
     i("cheddar_cheese", 0.25, "cup", "shredded, for serving", optional=True)],
    ["Scrub the potato, dry it, and poke it 4 or 5 times on each side with a fork so steam can escape.",
     "Rub it with the oil and season with the salt and pepper. Set it on a microwave-safe plate.",
     "Microwave on high 5 minutes. Flip it with tongs or an oven mitt; it will be very hot.",
     "Microwave 3 minutes more. If a knife doesn't slide easily into the center, keep going in 1-minute bursts.",
     "Split it open, fluff the inside with a fork, and top with butter and cheese if you like."],
    [ref("The Kitchn", "How To Bake a Potato in the Microwave", "https://www.thekitchn.com/how-to-bake-a-potato-in-the-microwave-226751",
         "Amounts match: 1 russet, poked, rubbed with oil and salt; 5 minutes, flip, 3 minutes, then 1-minute bursts.", amounts=True),
     ref("Mississippi State University Extension", "How to Make Microwave Baked Potatoes",
         "https://extension.msstate.edu/blogs/extension-for-real-life/how-make-microwave-baked-potatoes",
         "Same method: pierce the skin, cook about 4-5 minutes per side, check with a knife."),
     ref("Alphafoodie", "Microwave Baked Potato", "https://www.alphafoodie.com/microwave-baked-potato/",
         "Same timing for one medium potato: about 4 minutes per side.")],
    safety="Always pierce the skin so steam can escape, and use an oven mitt: the potato and plate get very hot."))

R.append(recipe("air_fryer_chicken_breast", "Air Fryer Chicken Breasts", "Dinner", 2, 5, 14,
    ["air fryer", "meat thermometer"],
    [i("chicken_breast", 1, "lb", "about 2 boneless, skinless breasts", core=True), i("paprika", 1, "tsp"),
     i("salt", 0.5, "tsp"), i("black_pepper", 0.5, "tsp"), i("garlic_powder", 0.5, "tsp"), i("onion_powder", 0.5, "tsp"),
     i("olive_oil", 1, "tbsp", "helps browning", optional=True)],
    ["Pat the chicken dry. If one end is much thicker, pound it so the breasts are an even thickness.",
     "Mix the paprika, salt, pepper, garlic powder and onion powder. Brush the chicken with the oil if using, then rub the spice mix all over.",
     "Preheat the air fryer to 380°F. Lay the chicken in the basket in a single layer, smooth side down.",
     "Air fry 6 minutes, flip, then cook 6 to 8 minutes more until a thermometer in the thickest part reads 165°F.",
     "Rest 5 minutes before slicing."],
    [ref("Bake It With Love", "Air Fryer Chicken Breast", "https://bakeitwithlove.com/air-fryer-chicken-breast",
         "Amounts match: 1 lb breasts, 1 tsp paprika, 1/2 tsp each salt, pepper, garlic powder and onion powder; 380 F, 6 minutes then 6-8 more, to 165 F.", amounts=True),
     ref("Jo Cooks", "Air Fryer Chicken Breast", "https://www.jocooks.com/recipes/air-fryer-chicken-breast/",
         "Same 380 F method with garlic powder, onion powder and paprika."),
     ref("Skinnytaste", "Air Fryer Chicken Breast", "https://www.skinnytaste.com/air-fryer-chicken-breast",
         "Same 380 F, 4-6 minutes per side to 165 F."), FSIS],
    safety=CHICKEN_NOTE))

R.append(recipe("air_fryer_fries", "Air Fryer French Fries", "Side", 3, 15, 35,
    ["air fryer"],
    [i("potato", 1.5, "lb", "russet, peeled", core=True), i("vegetable_oil", 2, "tbsp", "divided"),
     i("salt", 0.5, "tsp", "plus more to taste"), i("black_pepper", 1, "pinch")],
    ["Cut the potatoes lengthwise into 1/2-inch planks, then into 1/2-inch sticks.",
     "Rinse the sticks in a bowl of water, changing the water until it stays clear. Cover with hot tap water and soak 10 minutes.",
     "Drain, spread on paper towels and pat very dry. Toss with 1 tbsp of the oil.",
     "Air fry at 350°F for 8 minutes. Toss, then cook 5 to 10 minutes more until soft and pale.",
     "Toss with the remaining 1 tbsp oil and the salt. Raise the heat to 400°F and cook 15 to 20 minutes, tossing every 5 minutes, until golden and crisp. Season with pepper and serve."],
    [ref("America's Test Kitchen", "Air-Fryer French Fries", "https://www.americastestkitchen.com/recipes/11347-air-fryer-french-fries",
         "Amounts match: 1 1/2 lb russets, 2 tbsp oil in two stages, 1/2 tsp salt; rinse and 10-minute hot soak; 350 F then 400 F.", amounts=True),
     ref("Food Network Kitchen", "Air Fryer French Fries", "https://www.foodnetwork.com/recipes/food-network-kitchen/air-fryer-french-fries-7217365",
         "Same russet-and-oil method in a single layer."),
     ref("Tastes Better From Scratch", "Air Fryer Fries", "https://tastesbetterfromscratch.com/air-fryer-fries/",
         "Same hot-water soak and pat-dry step before air frying.")],
    inactive=10))

R.append(recipe("air_fryer_broccoli", "Air Fryer Broccoli", "Side", 4, 5, 10,
    ["air fryer"],
    [i("broccoli", 5, "cup", "12 oz florets, bite-sized", core=True), i("olive_oil", 1, "tbsp"), i("salt", 0.5, "tsp"),
     i("garlic_powder", 0.5, "tsp"), i("black_pepper", 0.25, "tsp"),
     i("lemon", 0.5, "whole", "juiced, for serving", optional=True), i("parmesan_cheese", 2, "tbsp", "grated, for serving", optional=True)],
    ["Preheat the air fryer to 375°F.",
     "Toss the broccoli with the oil, garlic powder, salt and pepper until evenly coated.",
     "Spread it in a single layer in the basket (in batches if needed) and air fry 8 to 10 minutes, shaking halfway, until the edges are crisp and the stems are tender.",
     "Finish with a squeeze of lemon or a sprinkle of parmesan if you like."],
    [ref("Gimme Some Oven", "Air Fryer Broccoli", "https://www.gimmesomeoven.com/air-fryer-broccoli/print/90163",
         "Amounts match: 12 oz florets, 1 tbsp olive oil, 1/2 tsp salt, 1/2 tsp garlic powder, 1/4 tsp pepper; 375 F for 8-10 minutes.", amounts=True),
     ref("Budget Bytes", "Air Fryer Broccoli", "https://www.budgetbytes.com/air-fryer-broccoli/",
         "Same oil and garlic powder toss, florets spaced out in the basket."),
     ref("Downshiftology", "Air Fryer Broccoli", "https://downshiftology.com/recipes/air-fryer-broccoli/",
         "Same olive oil, garlic powder, salt and pepper seasoning.")]))

R.append(recipe("mug_brownie", "Microwave Mug Brownie", "Dessert", 1, 3, 1,
    ["microwave", "microwave-safe mug"],
    [i("cocoa_powder", 3, "tbsp", "unsweetened", core=True), i("all_purpose_flour", 3, "tbsp", core=True),
     i("granulated_sugar", 3, "tbsp"), i("salt", 1, "pinch"), i("milk", 3, "tbsp"), i("vegetable_oil", 2.5, "tbsp"),
     i("vanilla_extract", 0.25, "tsp"), i("chocolate_chips", 2, "tbsp", optional=True)],
    ["In a 10- to 12-oz microwave-safe mug, stir the cocoa, flour, sugar and salt with a fork.",
     "Add the milk, oil and vanilla and stir until no dry flour remains. Stir in the chocolate chips if using.",
     "Microwave on high for 1 minute. If the center still looks wet, microwave in 10-second bursts until the top is just set but still soft.",
     "Let it cool for a minute before eating; the mug will be hot."],
    [ref("I Am Baker", "Brownie in a Mug", "https://iambaker.net/brownie-in-a-mug/",
         "Amounts match: 3 tbsp each cocoa, flour, sugar and milk, 2 1/2 tbsp oil, 1/4 tsp vanilla, optional 2 tbsp chips; 1 minute on high.", amounts=True),
     ref("Bigger Bolder Baking", "1 Minute Microwave Brownie In A Mug", "https://www.biggerbolderbaking.com/wprm_print/1-minute-microwave-brownie-in-a-mug-recipe",
         "Same method: dry ingredients mixed in the mug, then milk, oil and vanilla."),
     ref("Preppy Kitchen", "Brownie in a Mug", "https://preppykitchen.com/brownie-in-a-mug/",
         "Same cocoa, flour, sugar, milk, oil and vanilla batter in a 10-12 oz mug.")],
    safety="Don't eat the batter raw: it contains raw flour. The mug gets very hot."))

R.append(recipe("microwave_oatmeal", "2-Minute Microwave Oatmeal", "Breakfast", 1, 1, 2,
    ["microwave", "microwave-safe bowl"],
    [i("rolled_oats", 0.5, "cup", "old-fashioned", core=True), i("salt", 0.125, "tsp"), i("ground_cinnamon", 0.125, "tsp"),
     i("honey", 1, "tbsp", "for topping", optional=True), i("banana", 0.5, "whole", "sliced, for topping", optional=True)],
    ["In a microwave-safe bowl with tall sides (oats foam up), stir together the oats, 3/4 cup water, the salt and the cinnamon.",
     "Microwave on high 2 minutes. If there's still a lot of liquid, cook 10 to 30 seconds more.",
     "Stir and let stand 1 to 2 minutes to thicken. Top with honey and sliced banana if you like."],
    [ref("A Couple Cooks", "Microwave Oatmeal (2 Minutes!)", "https://www.acouplecooks.com/microwave-oatmeal/print/145686/",
         "Amounts match: 1/2 cup rolled oats, 3/4 cup water, 1/8 tsp salt, 1/8 tsp cinnamon; 2 minutes on high, then stand 1-2 minutes.", amounts=True),
     ref("WeightWatchers", "Microwave old-fashioned oatmeal", "https://weightwatchers.com/ca/en/recipe/microwave-old-fashioned-oatmeal/5dbaefe44957f900f318bea1",
         "Same 1/2 cup rolled oats microwaved on high until tender, then left to stand."),
     ref("Montana State University Extension", "Cooked Oatmeal", "https://montana.edu/extension/buyeatlivebetter/recipes/cookedoatmeal/index.html",
         "Same microwave method in a large bowl so it doesn't boil over.")],
    safety="Use a bowl with plenty of room: oats can boil over in the microwave. Honey isn't safe for babies under 1.",
    inactive=1))

# ---- Sides
R.append(recipe("garlic_bread", "Garlic Bread", "Side", 6, 10, 15,
    ["stovetop", "skillet", "oven"],
    [i("crusty_bread", 1, "loaf", "1 lb ciabatta or French bread", core=True), i("butter", 6, "tbsp"), i("olive_oil", 2, "tbsp"),
     i("garlic", 3, "clove", "minced", core=True), i("salt", 0.5, "tsp"), i("black_pepper", 0.25, "tsp"),
     i("fresh_parsley", 2, "tbsp", "finely chopped")],
    ["Heat the oven to 400°F with a rack in the middle.",
     "Melt the butter with the olive oil in a small skillet over low heat. Add the garlic and cook 1 to 2 minutes until soft and fragrant, without browning.",
     "Off the heat, stir in the salt, pepper and parsley.",
     "Slice the bread in half horizontally and spoon the garlic butter over both cut sides. Put the halves back together and wrap in foil.",
     "Bake 10 minutes, then unwrap and bake about 5 minutes more until toasted at the edges. Slice and serve."],
    [ref("Once Upon a Chef", "Garlic Bread", "https://www.onceuponachef.com/recipes/garlic-bread.html",
         "Amounts match: 6 tbsp butter, 2 tbsp olive oil, 3 garlic cloves, 1/2 tsp salt, 1/4 tsp pepper, 2 tbsp parsley, 1-lb loaf; 400 F wrapped 10 minutes, then 5 uncovered.", amounts=True),
     ref("The Recipe Critic", "The Best Homemade Garlic Bread", "https://therecipecritic.com/the-best-homemade-garlic-bread/",
         "Same 400 F bake of a halved loaf spread with garlic butter."),
     ref("The Daily Meal", "Easy Garlic Bread Recipe", "https://www.thedailymeal.com/1154191/easy-garlic-bread-recipe",
         "Same butter, garlic and parsley spread baked at 400 F.")]))

R.append(recipe("roasted_broccoli", "Roasted Broccoli", "Side", 4, 10, 25,
    ["oven", "sheet pan"],
    [i("broccoli", 6, "cup", "1 bunch (about 1 1/2 lb), cut into florets", core=True), i("olive_oil", 2, "tbsp"),
     i("salt", 0.5, "tsp"), i("black_pepper", 0.25, "tsp"), i("lemon", 0.5, "whole", "cut into wedges", optional=True)],
    ["Heat the oven to 425°F.",
     "Cut the broccoli into florets of similar size. Peel the thick stem and slice it into coins so nothing goes to waste.",
     "Toss the broccoli with the oil, salt and pepper on a sheet pan and spread it out so the pieces aren't crowded.",
     "Roast 20 to 25 minutes, turning once, until the edges are browned and the stems are tender.",
     "Squeeze lemon over the top if you like and serve."],
    [ref("Inspired Taste", "Roasted Broccoli", "https://inspiredtaste.net/37994/roasted-broccoli",
         "Amounts match: 1 1/2 lb broccoli, 2 tbsp oil, 1/2 tsp salt, 1/4 tsp pepper, optional lemon; 425 F for 20-30 minutes.", amounts=True),
     ref("Cookie and Kate", "Perfect Roasted Broccoli", "https://cookieandkate.com/perfect-roasted-broccoli-recipe/",
         "Same 2 tbsp olive oil and 425 F roast."),
     ref("Well Plated", "Roasted Broccoli", "https://www.wellplated.com/roasted-broccoli/",
         "Same 425 F roast with the peeled stem cut into pieces.")]))

R.append(recipe("mexican_rice", "Easy Mexican Rice", "Side", 6, 5, 30,
    ["stovetop", "large skillet with lid"],
    [i("white_rice", 1, "cup", "long-grain, uncooked", core=True), i("butter", 2, "tbsp"), i("ground_cumin", 1, "tsp"),
     i("chili_powder", 0.5, "tsp"), i("salt", 0.5, "tsp"), i("onion_powder", 0.5, "tsp"),
     i("tomato_sauce", 8, "oz", "1 can", core=True), i("chicken_broth", 2, "cup", "or vegetable broth")],
    ["Melt the butter in a large skillet that has a lid over medium heat.",
     "Add the rice, cumin, chili powder, salt and onion powder and stir 1 to 2 minutes to toast the rice.",
     "Whisk in the tomato sauce and chicken broth and bring to a boil.",
     "Cover, turn the heat down to a steady simmer, and cook 25 minutes without lifting the lid, until the liquid is absorbed and the rice is tender.",
     "Fluff with a fork and serve."],
    [ref("Le Crème de la Crumb", "Super Easy Mexican Rice", "https://www.lecremedelacrumb.com/wprm_print/super-easy-mexican-rice-spanish-rice",
         "Amounts match: 1 cup rice, 2 tbsp butter, 1 tsp cumin, 1/2 tsp each chili powder, salt and onion powder, 8 oz tomato sauce, 2 cups broth; covered 25 minutes.", amounts=True),
     ref("Spend With Pennies", "Mexican Rice", "https://www.spendwithpennies.com/mexican-rice/",
         "Same toasted rice simmered in broth and tomato sauce with cumin and chili powder."),
     ref("I Heart Naptime", "Easy Authentic Mexican Rice", "https://www.iheartnaptime.net/easy-mexican-rice",
         "Same broth, tomato sauce and cumin, covered until absorbed.")],
    safety=RICE_NOTE + " Use vegetable broth to make this vegetarian."))

R.append(recipe("cucumber_tomato_salad", "Cucumber Tomato Salad", "Side", 4, 15, 0,
    ["mixing bowls"],
    [i("cucumber", 1, "whole", "chopped (about 2 cups)", core=True), i("tomato", 2, "whole", "chopped (about 2 cups)", core=True),
     i("red_onion", 0.25, "whole", "thinly sliced (about 1/4 cup)"), i("fresh_parsley", 2, "tbsp", "chopped"),
     i("olive_oil", 3, "tbsp"), i("red_wine_vinegar", 1, "tbsp"), i("lemon", 0.5, "whole", "juiced (about 1 tbsp)"),
     i("salt", 0.5, "tsp"), i("black_pepper", 0.25, "tsp")],
    ["Put the cucumber, tomatoes, red onion and parsley in a large bowl.",
     "In a small bowl, whisk the olive oil, red wine vinegar, lemon juice, salt and pepper.",
     "Pour the dressing over the vegetables just before serving and toss."],
    [ref("The Forked Spoon", "Cucumber Tomato Salad", "https://theforkedspoon.com/wprm_print/cucumber-tomato-salad",
         "Amounts match: 2 cups each cucumber and tomato, 1/4 cup red onion, 2 tbsp parsley, 3 tbsp olive oil, 1 tbsp each red wine vinegar and lemon juice, 1/2 tsp salt, 1/4 tsp pepper.", amounts=True),
     ref("Love and Lemons", "Cucumber Tomato Salad", "https://www.loveandlemons.com/cucumber-tomato-salad/",
         "Same lemon, red wine vinegar and olive oil dressing over cucumber, tomato and onion."),
     ref("Natasha's Kitchen", "Cucumber Tomato Salad", "https://natashaskitchen.com/wprm_print/cucumber-tomato-salad",
         "Same cucumber, tomato and red onion base.")]))

R.append(recipe("garlic_green_beans", "Garlic Sautéed Green Beans", "Side", 4, 5, 6,
    ["stovetop", "large skillet"],
    [i("green_beans", 1, "lb", "trimmed", core=True), i("olive_oil", 1, "tbsp"), i("garlic", 3, "clove", "finely minced"),
     i("salt", 0.5, "tsp")],
    ["Heat a large skillet over high heat. When it's hot, add the oil and the green beans.",
     "Cook, tossing now and then, about 5 minutes, until the beans are bright green, tender-crisp and blistered in spots.",
     "Add the garlic and cook 1 minute more, tossing so it doesn't burn.",
     "Take the pan off the heat, toss with the salt and serve."],
    [ref("The Endless Meal", "Sauteed Green Beans with Garlic", "https://www.theendlessmeal.com/sauteed-green-beans-with-garlic/",
         "Amounts match: 1 lb green beans, 1 tbsp olive oil, 3 garlic cloves, 1/2 tsp salt; about 5 minutes, then 1 minute with the garlic.", amounts=True),
     ref("Food Faith Fitness", "Sautéed Green Beans", "https://www.foodfaithfitness.com/wprm_print/sauteed-green-beans",
         "Same 1 tbsp oil to 1 lb beans, cooked over medium-high, garlic added at the end."),
     ref("America's Test Kitchen", "Sautéed Green Beans with Garlic and Herbs",
         "https://www.americastestkitchen.com/recipes/4524-saut%C3%A9ed-green-beans-with-garlic-and-herbs",
         "Same skillet method with garlic added once the beans are browned.")]))

R.append(recipe("classic_hummus", "Classic Hummus", "Side", 8, 15, 0,
    ["food processor or blender"],
    [i("canned_chickpeas", 1, "can (15 oz)", "rinsed", core=True), i("tahini", 4, "tbsp", "1/4 cup, stirred well", core=True),
     i("lemon", 1, "whole", "juiced (2 tbsp)"), i("olive_oil", 2, "tbsp"), i("garlic", 1, "clove", "minced"),
     i("salt", 0.5, "tsp"), i("ground_cumin", 0.25, "tsp")],
    ["Stir 1/4 cup water and the lemon juice together in a cup. In another cup, whisk the tahini and olive oil.",
     "Process the chickpeas, garlic, salt and cumin in a food processor about 15 seconds until coarsely ground, scraping down the sides.",
     "With the machine running, pour in the lemon water, then the tahini mixture, and keep processing about 1 minute until very smooth.",
     "Cover and let it sit 30 minutes so the flavors come together. Drizzle with a little more olive oil to serve."],
    [ref("America's Test Kitchen", "Classic Hummus", "https://www.americastestkitchen.com/recipes/6873-classic-hummus",
         "Amounts match: 1 can chickpeas, 1/4 cup tahini, 2 tbsp each lemon juice and olive oil, 1/4 cup water, 1 garlic clove, 1/2 tsp salt, 1/4 tsp cumin; rest 30 minutes. (Pinch of cayenne omitted.)", amounts=True),
     ref("University of Maryland Extension", "Hummus Recipe", "https://www.extension.umd.edu/resource/hummus",
         "Same method: lemon water and tahini-oil added in stages to ground chickpeas."),
     ref("Once Upon a Chef", "Hummus", "https://www.onceuponachef.com/recipes/hummus.html",
         "Same chickpea, tahini, lemon, garlic and cumin blend.")],
    safety="Contains sesame (tahini). Refrigerate leftovers within 2 hours.", inactive=30))

# ---- Desserts
R.append(recipe("chocolate_chip_cookies", "Classic Chocolate Chip Cookies", "Dessert", 60, 15, 25,
    ["oven", "baking sheet", "mixing bowls", "electric mixer or wooden spoon"],
    [i("all_purpose_flour", 2.25, "cup", core=True), i("baking_soda", 1, "tsp"), i("salt", 1, "tsp"),
     i("butter", 16, "tbsp", "2 sticks, softened", core=True), i("granulated_sugar", 0.75, "cup"),
     i("brown_sugar", 0.75, "cup", "packed"), i("vanilla_extract", 1, "tsp"), i("eggs", 2, "whole"),
     i("chocolate_chips", 2, "cup", "one 12-oz bag", core=True)],
    ["Heat the oven to 375°F.",
     "Whisk the flour, baking soda and salt in a small bowl.",
     "In a large bowl, beat the butter, granulated sugar, brown sugar and vanilla until creamy. Beat in the eggs one at a time.",
     "Gradually mix in the flour mixture, then stir in the chocolate chips.",
     "Drop rounded tablespoons of dough onto ungreased baking sheets and bake 9 to 11 minutes, until golden brown at the edges.",
     "Cool on the sheets 2 minutes, then move the cookies to a rack to cool completely."],
    [ref("Nestlé Toll House", "Original Nestlé Toll House Chocolate Chip Cookies", "https://www.verybestbaking.com/node/24121",
         "Amounts match: 2 1/4 cups flour, 1 tsp each baking soda and salt, 1 cup butter, 3/4 cup each sugar and brown sugar, 1 tsp vanilla, 2 eggs, 2 cups chips; 375 F for 9-11 minutes. (Optional nuts left out.)", amounts=True),
     ref("I Heart Naptime", "Nestle Toll House Cookies", "https://www.iheartnaptime.net/nestle-toll-house-cookie-recipe",
         "Same back-of-the-bag method: cream, add flour mixture, stir in chips, drop by rounded tablespoon."),
     ref("The Daily Meal", "Original Nestlé Toll House Chocolate Chip Cookies", "https://www.thedailymeal.com/recipes/original-nestl-toll-house-chocolate-chip-cookies-recipe-0",
         "Same ingredient list and quantities.")],
    safety="Don't eat raw cookie dough: it contains raw egg and raw flour."))

R.append(recipe("rice_pudding", "Leftover Rice Pudding", "Dessert", 4, 2, 20,
    ["stovetop", "saucepan"],
    [i("white_rice", 2, "cup", "cooked (leftover)", core=True), i("milk", 2, "cup", core=True), i("granulated_sugar", 5, "tbsp"),
     i("ground_cinnamon", 0.5, "tsp", "plus more for serving"), i("vanilla_extract", 0.75, "tsp")],
    ["Combine the cooked rice, milk, sugar and cinnamon in a medium saucepan.",
     "Bring to a gentle simmer over medium heat and cook 15 to 20 minutes, stirring often so it doesn't stick, until thick and creamy.",
     "Take it off the heat and stir in the vanilla. It thickens more as it cools.",
     "Serve warm or chilled with a little extra cinnamon on top."],
    [ref("Food Faith Fitness", "Leftover Rice Pudding", "https://www.foodfaithfitness.com/wprm_print/leftover-rice-pudding",
         "Amounts match: 2 cups cooked rice, 2 cups milk, 5 tbsp sugar, 1/2 tsp cinnamon, 3/4 tsp vanilla.", amounts=True),
     ref("Taste of Home", "Leftover Rice Pudding", "https://www.tasteofhome.com/recipes/leftover-rice-pudding/print",
         "Same cooked rice simmered in 2 cups milk with sugar, vanilla added at the end."),
     ref("Insanely Good Recipes", "Rice Pudding with Cooked Rice", "https://insanelygoodrecipes.com/rice-pudding-with-leftover-rice/",
         "Same 15-20 minute simmer, stirring often, until thick.")],
    safety="Only use cooked rice that was refrigerated within 1-2 hours of cooking. Refrigerate leftovers and eat within 3-4 days."))

R.append(recipe("pb_energy_bites", "No-Bake Peanut Butter Energy Bites", "Dessert", 10, 15, 0,
    ["mixing bowls"],
    [i("rolled_oats", 1.25, "cup", "quick or old-fashioned", core=True), i("peanut_butter", 0.5, "cup", core=True),
     i("honey", 0.333, "cup"), i("chocolate_chips", 0.5, "cup"), i("vanilla_extract", 1, "tsp"),
     i("ground_cinnamon", 0.5, "tsp", optional=True)],
    ["Stir the oats, peanut butter, honey, chocolate chips, vanilla and cinnamon together in a large bowl until evenly mixed.",
     "If the mixture is too sticky to roll, chill it 20 to 30 minutes.",
     "Roll into 1-inch balls.",
     "Keep them in an airtight container in the fridge for up to a week."],
    [ref("UTHealth Houston WIC (from University of Maine Extension)", "No-Bake Chocolate Chip Bites", "https://med.uth.edu/wic/recipe/no-bake-chocolate-chip-bites",
         "Amounts match: 1 1/4 cups oats, 1/2 cup chocolate chips, 1/2 cup peanut butter, 1/3 cup honey, 1 tsp vanilla, optional 1/2 tsp cinnamon.", amounts=True),
     ref("University of Nebraska-Lincoln Extension", "Peanut Butter Energy Bites", "https://food.unl.edu/recipe/peanut-butter-energy-bites",
         "Same peanut butter, oats, honey and chocolate chips rolled into balls."),
     ref("Penn State Extension", "Easy Energy Health Bites", "https://extension.psu.edu/easy-energy-health-bites-recipe",
         "Same no-bake method with peanut butter, honey, vanilla, oats and chips.")],
    safety="Contains peanuts. Honey isn't safe for babies under 1. Keep refrigerated.", inactive=30))

# ---- Vegan & vegetarian mains
R.append(recipe("chickpea_curry", "Quick Chickpea Curry", "Dinner", 6, 10, 20,
    ["stovetop", "large pot"],
    [i("olive_oil", 2, "tbsp"), i("yellow_onion", 1, "whole", "diced"), i("garlic", 2, "clove", "minced"),
     i("canned_chickpeas", 2, "can (15 oz)", "drained", core=True), i("tomato_sauce", 20, "oz", core=True),
     i("curry_powder", 1, "tbsp", core=True), i("fresh_cilantro", 4, "tbsp", "chopped, for serving", optional=True)],
    ["Cook the onion and garlic in the olive oil in a large pot over medium heat 3 to 5 minutes, until soft.",
     "Add the drained chickpeas, the tomato sauce, the curry powder and 1 cup water. Stir well.",
     "Bring to a simmer and cook 10 to 15 minutes, stirring now and then, until slightly thickened. Taste and add salt if needed.",
     "Top with cilantro and serve over rice or with bread."],
    [ref("Budget Bytes", "Quick Curried Chickpeas", "https://www.budgetbytes.com/quick-curried-chick-peas/",
         "Amounts match: 2 tbsp olive oil, 1 onion, 2 garlic cloves, 2 cans chickpeas, 20 oz tomato sauce, 1 cup water, 1 tbsp curry powder, cilantro.", amounts=True),
     ref("RecipeTin Eats", "Chickpea Potato Curry (Chana Aloo)", "https://www.recipetineats.com/easy-chickpea-potato-curry-chana-aloo-curry/",
         "Same method: soften onion and garlic, add curry spices, simmer canned chickpeas in tomato about 15 minutes."),
     ref("University of Saskatchewan", "Chickpea Curry", "https://gardening.usask.ca/gardening-advice/gardenline-nested-pages/fitecontent/articles-recipes/article-recipes-pulses/article-recipes-chickpeas/article-recipes-pulses-chickpeas-curry.php",
         "Same onion, garlic, curry powder, tomato and canned chickpeas simmered together.")]))

R.append(recipe("lentil_soup", "Hearty Lentil Soup", "Lunch", 6, 15, 45,
    ["stovetop", "large pot"],
    [i("olive_oil", 2, "tbsp"), i("yellow_onion", 1, "whole", "diced"), i("carrot", 2, "whole", "diced (about 1 cup)"),
     i("celery", 3, "stalk", "diced (about 1 cup)"), i("garlic", 4, "clove", "minced"), i("paprika", 1, "tsp", "smoked"),
     i("salt", 0.5, "tsp"), i("black_pepper", 0.5, "tsp"), i("ground_cumin", 0.5, "tsp"),
     i("vegetable_broth", 8, "cup", core=True), i("canned_crushed_tomatoes", 28, "oz", "1 can"),
     i("dried_lentils", 2.25, "cup", "1 lb brown lentils, rinsed", core=True), i("lemon", 1, "whole", "juiced (2 tbsp)")],
    ["Heat the olive oil in a large pot over medium heat. Add the onion, carrot, celery, garlic, paprika, salt, pepper and cumin and cook about 5 minutes, until the onion is soft.",
     "Add the vegetable broth, crushed tomatoes and lentils. Bring to a boil.",
     "Cover, lower the heat and simmer 30 to 45 minutes, stirring now and then, until the lentils are soft.",
     "Stir in the lemon juice, taste for salt and serve."],
    [ref("Live Eat Learn", "Lentil Soup", "https://www.liveeatlearn.com/lentil-soup/",
         "Amounts match: 1 onion, 1 cup each carrots and celery, 4 garlic cloves, 1 tsp smoked paprika, 1/2 tsp each salt, pepper and cumin, 8 cups vegetable broth, 28 oz crushed tomatoes, 1 lb brown lentils, 2 tbsp lemon juice; simmer 30-45 minutes. (We use the olive oil option instead of butter so it stays vegan, and leave out the 1/2 tsp coriander.)", amounts=True),
     ref("Connoisseurus Veg", "Lentil Soup", "https://www.connoisseurusveg.com/wprm_print/slow-cooker-lentil-soup",
         "Same 1 lb lentils, onion, carrots, celery, garlic, cumin, 8 cups broth and tomatoes."),
     ref("Feel Good Foodie", "Lentil Soup", "https://feelgoodfoodie.net/recipe/lentil-soup",
         "Same carrot, celery and onion base simmered with lentils, cumin and broth.")],
    safety="Rinse the lentils and pick out any small stones first. Refrigerate leftovers within 2 hours."))

R.append(recipe("black_bean_tacos", "Spiced Black Bean Tacos", "Dinner", 4, 5, 10,
    ["stovetop", "large skillet"],
    [i("olive_oil", 2, "tbsp"), i("canned_black_beans", 2, "can (15 oz)", "drained and rinsed", core=True),
     i("ground_cumin", 1, "tbsp"), i("dried_oregano", 1, "tbsp"), i("chili_powder", 2, "tsp", optional=True),
     i("garlic_powder", 0.5, "tsp"), i("salt", 0.25, "tsp"), i("black_pepper", 0.25, "tsp"),
     i("flour_tortillas", 8, "whole", "small", core=True), i("avocado", 1, "whole", "sliced, for topping", optional=True)],
    ["Heat the olive oil in a large skillet over medium heat.",
     "Add the black beans, cumin, oregano, chili powder, garlic powder, salt and pepper. Cook 5 to 8 minutes, stirring, and mash some of the beans so the filling holds together. Add a splash of water if it gets dry.",
     "Warm the tortillas in a dry pan or the microwave.",
     "Fill the tortillas with the beans and top with avocado or your favorite toppings."],
    [ref("Simple Vegan Blog", "The Best Vegan Tacos", "https://simpleveganblog.com/wprm_print/vegan-tacos",
         "Amounts match: 2 tbsp olive oil, 2 cans black beans, 1 tbsp each cumin and oregano, 2 tsp chili powder, 1/2 tsp garlic powder, 1/4 tsp each salt and pepper, 8 small tortillas.", amounts=True),
     ref("Cookie and Kate", "Easy Black Bean Tacos", "https://cookieandkate.com/easy-black-bean-tacos-recipe/print/36222/",
         "Same canned black beans warmed with spices and partly mashed for filling."),
     ref("Spend With Pennies", "Black Bean Tacos", "https://www.spendwithpennies.com/black-bean-tacos/",
         "Same black beans seasoned with chili powder and cumin in a skillet.")]))

# ---- Breakfast
R.append(recipe("avocado_toast", "Avocado Toast", "Breakfast", 2, 5, 3,
    ["toaster"],
    [i("sandwich_bread", 2, "slice", "any kind", core=True), i("avocado", 1, "whole", "large", core=True),
     i("lemon", 0.25, "whole", "juiced (about 1 tsp)"), i("olive_oil", 2, "tsp"), i("salt", 1, "pinch"),
     i("black_pepper", 1, "pinch"), i("red_pepper_flakes", 1, "pinch", optional=True)],
    ["Toast the bread until golden.",
     "In a small bowl, mash the avocado with the lemon juice, leaving it a little chunky.",
     "Spread the avocado on the toast. Drizzle each slice with about 1 tsp olive oil.",
     "Sprinkle with salt, pepper and red pepper flakes if you like. Eat right away."],
    [ref("The Forked Spoon", "Avocado Toast Recipe", "https://theforkedspoon.com/wprm_print/avocado-toast-recipe",
         "Amounts match: 2 slices bread, 1 large avocado, 1 tsp lemon juice, 2 tsp olive oil, salt, pepper and red pepper flakes.", amounts=True),
     ref("Budget Bytes", "Avocado Toast", "https://www.budgetbytes.com/avocado-toast/",
         "Same 1 avocado mashed with about 1 tsp lemon juice, salt and pepper, topped with red pepper flakes."),
     ref("Food Network (Colombe Jacobsen)", "Mashed Avocado Toasts", "https://www.foodnetwork.com/recipes/mashed-avocado-toasts-recipe-2009592",
         "Same mash-with-lemon method, finished with olive oil and red pepper flakes.")]))

R.append(recipe("basic_crepes", "Basic Crepes", "Breakfast", 4, 5, 20,
    ["stovetop", "nonstick skillet"],
    [i("all_purpose_flour", 1, "cup", core=True), i("eggs", 2, "whole", core=True), i("milk", 0.5, "cup"),
     i("salt", 0.25, "tsp"), i("butter", 3, "tbsp", "2 tbsp melted for the batter, about 1 tbsp for the pan")],
    ["Whisk the flour and eggs together in a large bowl.",
     "Gradually whisk in the milk and 1/2 cup water until smooth.",
     "Add the salt and 2 tbsp melted butter and beat until the batter is smooth and thin.",
     "Heat a nonstick skillet over medium heat and brush it lightly with butter. Pour in about 1/4 cup batter and tilt the pan so it coats the bottom in a thin layer.",
     "Cook about 2 minutes until the bottom is light brown, flip with a spatula, and cook 1 minute more. Repeat with the rest of the batter, buttering the pan as needed."],
    [ref("Australian Eggs", "Basic Crepes", "https://www.australianeggs.org.au/recipes-and-cooking/basic-crepes",
         "Amounts match: 1 cup flour, 2 eggs, 1/2 cup milk, 1/2 cup water, 1/4 tsp salt, 2 tbsp melted butter, plus butter for the pan.", amounts=True),
     ref("Food Network (Anne Burrell)", "Crepes", "https://www.foodnetwork.com/recipes/anne-burrell/crepes-3866571",
         "Same 1 cup flour, 2 eggs, melted butter and 1/2 cup water batter."),
     ref("Tasting Table", "Easy Crepes Recipe", "https://www.tastingtable.com/937817/easy-crepes-recipe",
         "Same 1 cup flour, 2 eggs, milk and water batter cooked thin in a buttered pan.")],
    difficulty="Medium"))

# ---- Meat & seafood dinners
R.append(recipe("chicken_fajitas", "Weeknight Chicken Fajitas", "Dinner", 4, 10, 15,
    ["stovetop", "large skillet", "meat thermometer"],
    [i("chicken_breast", 0.875, "lb", "2 breasts (6-8 oz each), sliced thin", core=True), i("chili_powder", 1, "tsp"),
     i("ground_cumin", 0.5, "tsp"), i("salt", 0.5, "tsp"), i("black_pepper", 0.25, "tsp"), i("vegetable_oil", 4, "tbsp", "divided"),
     i("bell_pepper", 1, "whole", "red, sliced thin"), i("yellow_onion", 1, "whole", "halved and sliced thin"),
     i("fresh_cilantro", 2, "tbsp", "chopped", optional=True), i("lime", 0.5, "whole", "juiced (4 tsp)"),
     i("flour_tortillas", 8, "whole", "8-inch, warmed", core=True)],
    ["Mix the chili powder, cumin, salt and pepper. Pat the chicken dry and toss it with the spice mix.",
     "Heat 2 tbsp of the oil in a large skillet over medium-high heat until shimmering. Cook the chicken in a single layer, stirring once or twice, 4 to 6 minutes until browned and 165°F inside. Move it to a plate.",
     "Add the remaining 2 tbsp oil, the bell pepper and the onion. Cook 5 to 7 minutes, stirring, until softened and browned at the edges.",
     "Return the chicken to the pan, stir in the lime juice and cilantro, and serve in the warm tortillas."],
    [ref("America's Test Kitchen", "Weeknight Skillet Chicken Fajitas", "https://www.americastestkitchen.com/recipes/7603-weeknight-skillet-chicken-fajitas",
         "Amounts match: 1 tsp chili powder, 1/2 tsp cumin, 1/2 tsp salt, 1/4 tsp pepper, 2 breasts, 1/4 cup oil, 1 red bell pepper, 1 onion, 2 tbsp cilantro, 4 tsp lime juice, 8 flour tortillas.", amounts=True),
     ref("Le Crème de la Crumb", "Chicken Fajitas Skillet", "https://www.lecremedelacrumb.com/chicken-fajitas-skillet",
         "Same one-skillet method with chili powder and cumin, finished with lime."),
     ref("Budget Bytes", "Stovetop Chicken Fajitas", "https://www.budgetbytes.com/stovetop-chicken-fajitas/",
         "Same thin-sliced chicken breast, peppers and onion in one skillet."), FSIS],
    safety=CHICKEN_NOTE))

R.append(recipe("sloppy_joes", "Sloppy Joes", "Dinner", 6, 10, 20,
    ["stovetop", "large skillet", "meat thermometer"],
    [i("ground_beef", 1, "lb", "lean", core=True), i("yellow_onion", 0.5, "whole", "chopped (about 1/3 cup)"),
     i("bell_pepper", 0.5, "whole", "red, chopped (about 1/3 cup)"), i("garlic", 2, "clove", "minced (about 1 tsp)"),
     i("ketchup", 12, "tbsp", "3/4 cup", core=True), i("brown_sugar", 1, "tbsp"), i("yellow_mustard", 1, "tsp"),
     i("worcestershire_sauce", 0.5, "tsp"), i("salt", 0.25, "tsp", "to taste"), i("black_pepper", 1, "pinch"),
     i("hamburger_buns", 6, "whole", "toasted")],
    ["Brown the ground beef with the onion, bell pepper and garlic in a large skillet over medium-high heat, breaking the meat up, until no pink remains and it reaches 160°F. Drain off the fat.",
     "Stir in the ketchup, brown sugar, mustard, Worcestershire and a splash of water. Season with salt and pepper.",
     "Cover and simmer on low 10 to 15 minutes, stirring now and then, until thick.",
     "Spoon onto the toasted buns."],
    [ref("I Heart Naptime", "Easy Homemade Sloppy Joes", "https://www.iheartnaptime.net/wprm_print/easy-homemade-sloppy-joes",
         "Amounts match: 1 lb lean beef, 1/3 cup each onion and red bell pepper, 1 tsp garlic, 3/4 cup ketchup, 1 tbsp brown sugar, 1 tsp mustard, 1/2 tsp Worcestershire; covered 10-15 minutes.", amounts=True),
     ref("Culinary Hill", "The Best Sloppy Joes", "https://www.culinaryhill.com/the-best-sloppy-joes-2/",
         "Same browned beef in a ketchup, brown sugar, Worcestershire and mustard sauce."),
     ref("Food Network Kitchen", "The Best Sloppy Joes", "https://www.foodnetwork.com/recipes/food-network-kitchen/the-best-sloppy-joes-7263253",
         "Same beef, bell pepper and garlic simmered with ketchup, brown sugar, Worcestershire and mustard."), FSIS],
    safety=BEEF_NOTE + " Contains fish (anchovies in Worcestershire sauce)."))

R.append(recipe("tuna_salad_sandwich", "Tuna Salad Sandwiches", "Lunch", 4, 15, 0,
    ["mixing bowls"],
    [i("canned_tuna", 2, "can (5-6 oz)", "packed in water, drained", core=True), i("celery", 1, "stalk", "chopped (about 1/2 cup)"),
     i("yellow_onion", 0.25, "whole", "chopped (about 1/4 cup)"), i("mayonnaise", 8, "tbsp", "1/2 cup", core=True),
     i("lemon", 0.125, "whole", "juiced (1 tsp)"), i("salt", 0.25, "tsp"), i("black_pepper", 0.25, "tsp"),
     i("sandwich_bread", 8, "slice", core=True)],
    ["Drain the tuna well and flake it into a medium bowl with a fork.",
     "Add the celery, onion, mayonnaise, lemon juice, salt and pepper and mix until combined.",
     "Spread the tuna salad on 4 slices of bread and top with the other 4."],
    [ref("Betty Crocker", "Tuna Salad Sandwiches", "https://bettycrocker.com/recipes/tuna-salad-sandwiches/1516cf19-d7c2-44ea-8698-5e9f3c5aed4d",
         "Amounts match: 2 cans tuna, 1/2 cup celery, 1/4 cup onion, 1/2 cup mayonnaise, 1 tsp lemon juice, 1/4 tsp each salt and pepper, 8 slices bread.", amounts=True),
     ref("Mayo Clinic", "Tuna salad sandwiches", "https://mayoclinic.org/healthy-lifestyle/recipes/tuna-salad-sandwiches/rcp-20049843",
         "Same 2 cans tuna, 1/2 cup celery and 1 tsp lemon juice mixed with mayonnaise."),
     ref("America's Test Kitchen (Cook's Country)", "Classic Tuna Salad", "https://www.americastestkitchen.com/cookscountry/recipes/8311-classic-tuna-salad",
         "Same drained tuna, mayonnaise, celery, onion and lemon juice.")],
    safety="Keep tuna salad refrigerated and don't leave it out more than 2 hours. Contains fish and egg (mayonnaise)."))

R.append(recipe("garlic_butter_shrimp", "Garlic Butter Shrimp", "Dinner", 4, 10, 8,
    ["stovetop", "large skillet"],
    [i("shrimp", 1, "lb", "16-20 count, peeled and deveined", core=True), i("butter", 5, "tbsp", "divided"),
     i("garlic", 4, "clove", "finely minced", core=True), i("lemon", 0.5, "whole", "2 tsp juice plus 1 tsp zest"),
     i("salt", 0.5, "tsp"), i("black_pepper", 0.25, "tsp"), i("red_pepper_flakes", 0.25, "tsp", optional=True),
     i("fresh_parsley", 1, "tbsp", "chopped", optional=True)],
    ["Pat the shrimp dry with paper towels.",
     "Melt 2 tbsp of the butter in a large skillet over medium-high heat. Add the shrimp in a single layer and cook 1 to 2 minutes per side, until the flesh is pearly and opaque. Move them to a plate.",
     "Turn the heat to medium, melt the remaining 3 tbsp butter, and cook the garlic 30 to 60 seconds until fragrant.",
     "Return the shrimp to the pan and toss. Off the heat, add the lemon juice and zest, salt, pepper and red pepper flakes. Sprinkle with parsley and serve."],
    [ref("Evolving Table", "Garlic Butter Shrimp", "https://www.evolvingtable.com/wprm_print/garlic-butter-shrimp-recipe",
         "Amounts match: 1 lb shrimp, 5 tbsp butter divided, 4 garlic cloves, 2 tsp lemon juice, 1 tsp zest, 1/2 tsp salt, 1/4 tsp pepper, optional red pepper flakes and parsley.", amounts=True),
     ref("Taste of Home", "Garlic Butter Shrimp", "https://www.tasteofhome.com/recipes/garlic-butter-shrimp",
         "Same 1 lb shrimp cooked in butter with garlic, finished with lemon juice."),
     ref("Jo Cooks", "Garlic Butter Shrimp", "https://www.jocooks.com/recipes/garlic-butter-shrimp/",
         "Same method: sear shrimp, add garlic and remaining butter, finish with lemon and parsley."), FSGOV],
    safety="Cook shrimp until the flesh is pearly and opaque (USDA / FoodSafety.gov). Contains shellfish."))

R.append(recipe("baked_salmon", "Lemon Garlic Baked Salmon", "Dinner", 4, 10, 15,
    ["oven", "sheet pan", "parchment paper", "meat thermometer"],
    [i("salmon", 1.5, "lb", "4 fillets, 6 oz each", core=True), i("olive_oil", 1, "tbsp"), i("salt", 0.5, "tsp", "to taste"),
     i("black_pepper", 0.25, "tsp", "to taste"), i("garlic", 2, "clove", "minced"),
     i("dried_oregano", 1, "tsp", "or another dried herb"), i("lemon", 1, "whole")],
    ["Heat the oven to 425°F and line a sheet pan with parchment paper.",
     "Pat the salmon dry, set it on the pan and season with salt and pepper.",
     "Stir the olive oil, garlic, oregano and the juice of half the lemon together. Brush it over the tops and sides of the salmon.",
     "Slice the rest of the lemon thinly and lay a slice on each fillet.",
     "Bake 12 to 15 minutes, until the thickest part reaches 145°F and flakes easily with a fork."],
    [ref("Northwestern Medicine", "Simple Baked Salmon", "https://www.nm.org/-/media/northwestern/resources/classes-and-events/leishman/northwestern-medicine-simple-baked-salmon.pdf",
         "Amounts match: four 6-oz fillets, 1 tbsp olive oil, 2 garlic cloves, 1 tsp dried herbs (oregano listed as an option), 1 lemon; 425 F until 145 F.", amounts=True),
     ref("Tasting Table", "Lemon-Garlic Baked Salmon", "https://tastingtable.com/971125/lemon-garlic-baked-salmon-recipe",
         "Same olive oil, garlic, salt and pepper, baked until the salmon reaches 145 F."),
     ref("Sally's Baking Addiction", "Quick & Easy Baked Lemon Garlic Salmon", "https://sallysbakingaddiction.com/baked-lemon-salmon/print/146178/",
         "Same lemon-garlic-oil coating on fillets on a lined sheet pan in a hot oven."), FSGOV],
    safety="Fish should reach 145 F (63 C) inside, or cook until the flesh is no longer translucent and flakes easily with a fork (USDA / FoodSafety.gov). Contains fish."))

# ---- New substitutes for the new ingredients
NEW_SUBS = [
    {"missing": "lime", "use": "lemon", "how": "Use the same amount of lemon juice."},
    {"missing": "lemon", "use": "lime", "how": "Use the same amount of lime juice."},
    {"missing": "red_onion", "use": "yellow_onion", "how": "Use the same amount; slice it very thin, since yellow onion is sharper raw."},
    {"missing": "onion_powder", "use": "garlic_powder", "how": "Use the same amount; the flavor changes but stays savory."},
    {"missing": "vegetable_broth", "use": "chicken_broth", "how": "Use the same amount. No longer vegetarian."},
    {"missing": "tomato_sauce", "use": "canned_crushed_tomatoes", "how": "Use the same amount; the dish will be a little chunkier."},
    {"missing": "crusty_bread", "use": "sandwich_bread", "how": "Spread the butter on slices and bake 6-8 minutes, unwrapped."},
    {"missing": "red_wine_vinegar", "use": "white_vinegar", "how": "Use about half as much; white vinegar is sharper."},
    {"missing": "fresh_cilantro", "use": "fresh_parsley", "how": "Use the same amount."},
]

if __name__ == "__main__":
    data = json.loads(DATA.read_text())
    have_ing = {x["id"] for x in data["ingredients"]}
    have_rec = {x["id"] for x in data["recipes"]}
    data["ingredients"] += [x for x in NEW_INGREDIENTS if x["id"] not in have_ing]
    data["recipes"] += [x for x in R if x["id"] not in have_rec]
    have_sub = {(s["missing"], s["use"]) for s in data["substitutes"]}
    data["substitutes"] += [s for s in NEW_SUBS if (s["missing"], s["use"]) not in have_sub]
    data["schema_version"] = "0.5"
    DATA.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n")
    print(f"{len(data['ingredients'])} ingredients, {len(data['recipes'])} recipes, {len(data['substitutes'])} substitutes")
