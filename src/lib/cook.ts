import "server-only";
import { db } from "./supabase";
import type { Item, UsedIngredient } from "./types";
import type { Username } from "./users";

/**
 * Record a cooked meal and take the used amounts out of the fridge(s).
 *
 * Choices made here (change them if you like):
 *   - Using more than what's left → the item goes to 0 (no error). Easier when you guess amounts.
 *   - Items at 0 are KEPT, not deleted, because cook history points at them.
 *     Every list already hides items with qty 0.
 *   - No transaction: supabase-js can't do one without a SQL function. Fine for 2 users.
 */
export async function cook(
  recipeId: number,
  cookedBy: Username,
  combined: boolean,
  used: UsedIngredient[],
): Promise<void> {
  const { data: log, error } = await db
    .from("cook_logs")
    .insert({ recipe_id: recipeId, cooked_by: cookedBy, combined })
    .select("id")
    .single<{ id: number }>();
  if (error) throw new Error(`cook_logs: ${error.message}`);

  for (const u of used) {
    const { data: item } = await db.from("items").select("*").eq("id", u.itemId).single<Item>();
    if (!item) continue;
    if (item.unit !== u.unit) throw new Error(`${item.name}: unit ${u.unit} ≠ ${item.unit}`);

    const taken = Math.min(u.qtyUsed, item.qty);
    await db.from("items").update({ qty: item.qty - taken }).eq("id", item.id);
    await db.from("cook_log_items").insert({
      cook_log_id: log.id,
      item_id: item.id,
      qty_used: taken,
      unit: item.unit,
    });
  }
}
