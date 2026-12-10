import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { db } from "./supabase";

const PAGE = 1000; // Supabase's default "Max rows": a single response never returns more than this

/**
 * Read every row of a table, 1000 at a time. `.range(0, 4999)` alone is NOT enough:
 * the server still cuts each response at Max rows, silently dropping the rest.
 * `orderBy` must make the order stable, or pages can overlap / skip rows.
 */
export async function selectAll<T>(
  table: string,
  columns: string,
  orderBy: string[],
): Promise<{ data: T[]; error: PostgrestError | null }> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    let q = db.from(table).select(columns);
    for (const col of orderBy) q = q.order(col);
    const { data, error } = await q.range(from, from + PAGE - 1);
    if (error) return { data: rows, error };
    rows.push(...(data as T[]));
    if (data.length < PAGE) return { data: rows, error: null };
  }
}
