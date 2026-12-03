// Kitchen gear shared by the app and the recipe checks.
// The user taps what they HAVE. Each recipe's equipment text maps to the gear it needs; "a or b" means either works.
// Basics (bowls, whisk, spatula, tongs, fork, parchment, masher) are assumed. The meat thermometer is never
// filtered out: recipes that need one keep it on their equipment list for food safety.
export const GEAR = [["stovetop", "Stovetop"], ["oven", "Oven"], ["toaster_oven", "Toaster oven"], ["pot", "Pot / saucepan"],
  ["skillet", "Skillet"], ["sheet_pan", "Sheet pan"], ["baking_dish", "Baking dish"], ["muffin_pan", "Muffin pan"], ["blender", "Blender"], ["microwave", "Microwave"], ["air_fryer", "Air fryer"]];
export const EQUIPMENT_NEEDS = {
  "stovetop": [["stovetop"]], "oven": [["oven"]], "oven or toaster oven": [["oven", "toaster_oven"]],
  "large pot": [["pot"]], "pot": [["pot"]], "saucepan": [["pot"]], "small saucepan": [["pot"]], "saucepan with lid": [["pot"]], "saucepan with tight lid": [["pot"]],
  "large skillet": [["skillet"]], "skillet": [["skillet"]], "nonstick skillet": [["skillet"]], "cast-iron skillet": [["skillet"]],
  "large skillet or wok": [["skillet"]], "skillet or wok": [["skillet"]], "skillet or griddle": [["skillet"]], "large skillet with lid": [["skillet"]],
  "large skillet or saucepan": [["skillet", "pot"]], "saucepan or skillet": [["skillet", "pot"]], "large pot or deep skillet with lid": [["pot", "skillet"]],
  "sheet pan": [["sheet_pan"]], "baking sheet": [["sheet_pan"]], "baking dish": [["baking_dish"]], "9x13 baking dish": [["baking_dish"]],
  "12-cup muffin pan": [["muffin_pan"]], "blender": [["blender"]], "blender or immersion blender": [["blender"]],
  "food processor or blender": [["blender"]], "microwave": [["microwave"]], "air fryer": [["air_fryer"]],
};
export const BASICS = ["meat thermometer", "spatula", "whisk", "mixing bowl", "mixing bowls", "parchment paper", "tongs", "bowl of ice water", "rubber spatula",
  "jar or bowl with lid", "shallow dish", "slotted spoon", "immersion blender or potato masher", "potato masher or fork", "potato masher", "sturdy metal spatula", "fork",
  "microwave-safe mug", "microwave-safe bowl", "microwave-safe plate", "toaster", "electric mixer or wooden spoon", "aluminum foil", "cooling rack"];
