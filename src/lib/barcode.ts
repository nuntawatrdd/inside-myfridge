// Turn an Open Food Facts product into something the add form can use.
// Pure functions only (no fetch), so they are easy to test.

export type ScannedProduct = { name: string; qty?: number; unit?: "g" | "kg" | "piece" };

export type OffProduct = {
  product_name_th?: string;
  product_name?: string;
  product_name_en?: string;
  brands?: string;
  quantity?: string;
};

// EAN-8, UPC-A (12), EAN-13, ITF-14
export const isBarcode = (code: string) => /^\d{8,14}$/.test(code);

/**
 * Read the package size. Only simple forms are understood:
 *   "500 g", "1kg", "1,5 kg", "250ml", "1 L", "10 pcs"
 * Multi-packs like "6 x 90 ml" are skipped (unclear what goes in the fridge).
 */
export function parseQuantity(text: string | undefined): Pick<ScannedProduct, "qty" | "unit"> {
  if (!text || /\dx|x\s*\d|×/i.test(text.replace(/\s+/g, ""))) return {};
  const m = text.trim().match(/^([\d]+(?:[.,]\d+)?)\s*(g|gr|kg|ml|cl|l|pcs|pieces?)\b/i);
  if (!m) return {};
  const n = Number(m[1].replace(",", "."));
  if (!(n > 0)) return {};
  switch (m[2].toLowerCase()) {
    case "g": case "gr": case "ml": return { qty: n, unit: "g" };   // ml ≈ g, same rule as LINE
    case "cl": return { qty: n * 10, unit: "g" };
    case "kg": return { qty: n, unit: "kg" };
    case "l": return { qty: n * 1000, unit: "g" };
    default: return { qty: n, unit: "piece" };
  }
}

export function toScanned(p: OffProduct): ScannedProduct | null {
  const name = (p.product_name_th || p.product_name || p.product_name_en || "").trim();
  if (!name) return null;
  return { name, ...parseQuantity(p.quantity) };
}
