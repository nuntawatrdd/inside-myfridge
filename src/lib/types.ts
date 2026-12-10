import type { Username } from "./users";

export type Unit = "g" | "piece";
export type Storage = "fridge" | "freezer";

export type Item = {
  id: number;
  owner: Username;
  name: string;
  qty: number;
  unit: Unit;
  storage: Storage;
  added_at: string;
};

// own recipes: qty + unit. TheMealDB recipes: measure only (free text like "2 cloves").
export type RecipeIngredient = { name: string; qty?: number; unit?: Unit; measure?: string | null };

export type Recipe = {
  id: number;
  name: string;
  name_th?: string | null; // Thai name for imported recipes (supabase/thai-names.sql); own recipes are Thai already
  level: "easy" | "advanced" | "unknown";
  equipment: string[];
  ingredients: RecipeIngredient[];
  dishes_to_wash: number | null;
  source: "own" | "themealdb";
  external_id: string | null;
  area: string | null;
  image_url: string | null;
  instructions: string | null;
  instructions_th?: string | null; // Thai steps for imported recipes (supabase/thai-instructions-*.sql)
};

// Extra data the engine needs to match imported (English) recipes.
export type MatchHelpers = {
  aliases: Map<string, string[]>; // thai item name → english names
  staples: Set<string>;           // always-have ingredients (english, lowercase)
};

// What the LINE parser turns a message into.
export type Command =
  | { type: "add"; owner: Username; name: string; qty: number; unit: Unit; storage: Storage }
  | { type: "list"; owner: Username }
  | { type: "menu"; owner: Username; combined: boolean }
  | { type: "help" }
  | { type: "unknown"; reason?: string };

// One line on the "cook this" page: how much was used from which item.
export type UsedIngredient = { itemId: number; qtyUsed: number; unit: Unit };

export type MenuSuggestion = {
  recipe: Recipe;
  // which item (and whose fridge) covers each ingredient
  sources: { ingredient: string; item: Item }[];
  missing: string[];
};
