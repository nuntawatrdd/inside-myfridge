import "server-only";
import { db } from "./supabase";
import { recommendMenus } from "./menu";
import type { Item, MenuSuggestion, Recipe } from "./types";
import type { Username } from "./users";

/**
 * Load everything the menu engine needs and run it.
 * owner = one user's fridge; combined = both fridges.
 * Shared by the web menu page and the LINE "menu" command.
 */
export async function suggestMenus(owner: Username, combined: boolean): Promise<MenuSuggestion[]> {
  const itemsQuery = db.from("items").select("*").gt("qty", 0);
  const [recipes, items, equipment, aliases, staples] = await Promise.all([
    loadRecipes(),
    combined ? itemsQuery : itemsQuery.eq("owner", owner),
    db.from("equipment").select("type"),
    db.from("ingredient_aliases").select("thai, english"),
    db.from("pantry_staples").select("name"),
  ]);

  const aliasMap = new Map<string, string[]>();
  for (const { thai, english } of (aliases.data ?? []) as { thai: string; english: string }[]) {
    const key = thai.trim().toLowerCase();
    aliasMap.set(key, [...(aliasMap.get(key) ?? []), english.trim().toLowerCase()]);
  }

  return recommendMenus(
    recipes,
    (items.data ?? []) as Item[],
    (equipment.data ?? []).map((r) => r.type as string),
    {
      aliases: aliasMap,
      staples: new Set((staples.data ?? []).map((r) => (r.name as string).toLowerCase())),
    },
  );
}

// Skip `instructions` (the biggest column): the list doesn't show it, the cook page loads it.
// Default page is 1000 rows; we have ~800.
const COLUMNS = "id, name, level, equipment, ingredients, dishes_to_wash, source, external_id, area, image_url";

async function loadRecipes(): Promise<Recipe[]> {
  const withThai = await db.from("recipes").select(`${COLUMNS}, name_th`).range(0, 4999);
  // Fails when supabase/thai-names.sql hasn't been run yet (no name_th column): work without Thai names.
  if (withThai.error) {
    const plain = await db.from("recipes").select(COLUMNS).range(0, 4999);
    return (plain.data ?? []) as Recipe[];
  }
  return (withThai.data ?? []) as Recipe[];
}

/**
 * English ingredient → Thai (from supabase/thai-names.sql).
 * Returns an empty map if that file hasn't been run, so callers just show English.
 */
export async function loadIngredientThai(): Promise<Map<string, string>> {
  const { data, error } = await db.from("ingredient_translations").select("english, thai").range(0, 4999);
  if (error) return new Map();
  return new Map((data as { english: string; thai: string }[]).map((r) => [r.english.toLowerCase(), r.thai]));
}
