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
    // Skip `instructions` (the biggest column): the list doesn't show it, the cook page loads it.
    // Default page is 1000 rows; we have ~800.
    db.from("recipes")
      .select("id, name, level, equipment, ingredients, dishes_to_wash, source, external_id, area, image_url")
      .range(0, 4999),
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
    (recipes.data ?? []) as Recipe[],
    (items.data ?? []) as Item[],
    (equipment.data ?? []).map((r) => r.type as string),
    {
      aliases: aliasMap,
      staples: new Set((staples.data ?? []).map((r) => (r.name as string).toLowerCase())),
    },
  );
}
