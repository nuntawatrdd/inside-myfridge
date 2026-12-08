import type { Item, MatchHelpers, MenuSuggestion, Recipe } from "./types";

// Names are compared loosely: "หมูบด", " หมูบด ", "Minced Pork" vs "minced pork" all match.
const norm = (s: string) => s.trim().toLowerCase();

const ageDays = (iso: string) => (Date.now() - new Date(iso).getTime()) / 86_400_000;

// Imported recipes have many ingredients and no exact amounts, so allow a few missing.
const MAX_MISSING_IMPORTED = 3;

/**
 * Pick menus that can be cooked from the given items.
 *
 * Two kinds of recipe:
 *   - own:       exact match. Same name, same unit, enough qty.
 *   - themealdb: "have it or not". An item matches if its name, or one of its aliases
 *                (หมูบด → minced pork), equals the ingredient. Pantry staples are skipped.
 *
 * Ranking (best first):
 *   1. fewer missing ingredients (0 = can cook now)
 *   2. own recipes before imported ones
 *   3. uses older items (clear out that ground pork that's been frozen for weeks)
 *   4. fewer dishes to wash (unknown counts as many)
 */
export function recommendMenus(
  recipes: Recipe[],
  items: Item[],
  equipment: string[],
  helpers: MatchHelpers,
): MenuSuggestion[] {
  const have = new Set(equipment);

  // Oldest first, so the oldest item is used up first.
  const pool = [...items].sort((a, b) => a.added_at.localeCompare(b.added_at));

  // Every English name each item answers to (its own name + aliases).
  const namesOf = new Map(
    pool.map((i) => [i.id, new Set([norm(i.name), ...(helpers.aliases.get(norm(i.name)) ?? [])])]),
  );

  const scored = recipes
    .filter((r) => r.equipment.every((e) => have.has(e)))
    .map((recipe) => {
      const sources: MenuSuggestion["sources"] = [];
      const missing: string[] = [];
      let oldest = 0;

      for (const ing of recipe.ingredients) {
        const name = norm(ing.name);

        if (recipe.source === "themealdb") {
          if (helpers.staples.has(name)) continue;
          const item = pool.find((i) => i.qty > 0 && namesOf.get(i.id)!.has(name));
          if (!item) missing.push(ing.name);
          else {
            sources.push({ ingredient: ing.name, item });
            oldest = Math.max(oldest, ageDays(item.added_at));
          }
          continue;
        }

        // own recipe: same name AND same unit (g can't be compared with pieces), enough qty.
        const matches = pool.filter((i) => norm(i.name) === name && i.unit === ing.unit);
        const total = matches.reduce((sum, i) => sum + i.qty, 0);
        if (total < (ing.qty ?? 0) || !matches.length) {
          missing.push(ing.name);
          continue;
        }
        // Take from the oldest items until the amount is covered.
        let need = ing.qty ?? 0;
        for (const item of matches) {
          sources.push({ ingredient: ing.name, item });
          oldest = Math.max(oldest, ageDays(item.added_at));
          need -= item.qty;
          if (need <= 0) break;
        }
      }

      return { suggestion: { recipe, sources, missing }, oldest };
    })
    .filter(
      ({ suggestion: s }) =>
        s.sources.length > 0 &&
        (s.recipe.source === "own" || s.missing.length <= MAX_MISSING_IMPORTED),
    );

  const own = (r: Recipe) => (r.source === "own" ? 0 : 1);
  const dishes = (r: Recipe) => r.dishes_to_wash ?? 99;

  scored.sort(
    (a, b) =>
      a.suggestion.missing.length - b.suggestion.missing.length ||
      own(a.suggestion.recipe) - own(b.suggestion.recipe) ||
      b.oldest - a.oldest ||
      dishes(a.suggestion.recipe) - dishes(b.suggestion.recipe),
  );

  return scored.map((s) => s.suggestion);
}
