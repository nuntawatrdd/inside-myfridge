import type { Item, Recipe } from "./types";

export const EMOJI: Record<string, string> = { bambam: "😎", nano: "🙂" };

// 1500 g → "1.5 kg", 300 g → "300 g", 4 piece → "4 ชิ้น"
export function formatQty(qty: number, unit: Item["unit"]): string {
  if (unit === "piece") return `${qty} ชิ้น`;
  if (qty >= 1000) return `${+(qty / 1000).toFixed(2)} kg`;
  return `${+qty.toFixed(1)} g`;
}

export function daysSince(iso: string): number {
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
}

// Rough "use it soon" hint. The freezer keeps food much longer than the fridge.
export type Freshness = "fresh" | "soon" | "old";
export function freshness(item: Item): Freshness {
  const d = daysSince(item.added_at);
  const [soon, old] = item.storage === "freezer" ? [30, 60] : [3, 6];
  return d >= old ? "old" : d >= soon ? "soon" : "fresh";
}

// Thai name first; imported recipes keep the English one as a subtitle.
export function recipeTitle(r: Pick<Recipe, "name" | "name_th">): { title: string; subtitle?: string } {
  return r.name_th ? { title: r.name_th, subtitle: r.name } : { title: r.name };
}
