"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/supabase";
import { isUser } from "@/lib/users";
import { isBarcode, toScanned, type OffProduct, type ScannedProduct } from "@/lib/barcode";

// On error the typed values come back too: React resets the form after every action,
// so the client puts them back instead of making the user type (or scan) again.
export type AddValues = { name: string; qty: string; unit: string; storage: string };
export type AddState = { error?: string; added?: string; values?: AddValues };
export type ItemState = { error?: string; done?: boolean; values?: { qty: string; unit: string; storage: string } };

// Add one item to a fridge. Returns the error instead of failing silently.
export async function addItem(_prev: AddState, form: FormData): Promise<AddState> {
  const owner = String(form.get("owner"));
  const name = String(form.get("name") ?? "").trim();
  const unit = String(form.get("unit"));
  const qty = Number(form.get("qty"));
  const storage = String(form.get("storage"));
  const values = { name, qty: String(form.get("qty") ?? ""), unit, storage };

  if (!isUser(owner)) return { error: "ไม่รู้จัก user นี้", values };
  if (!name) return { error: "ใส่ชื่อของด้วย", values };
  if (!(qty > 0)) return { error: "จำนวนต้องมากกว่า 0", values };

  const { error } = await db.from("items").insert({
    owner,
    name,
    qty: unit === "kg" ? qty * 1000 : qty, // store kg as g
    unit: unit === "kg" ? "g" : unit,
    storage,
  });
  if (error) return { error: `บันทึกไม่ได้: ${error.message}`, values };

  revalidatePath(`/${owner}`);
  return { added: name };
}

/**
 * Change an item's amount or storage. Setting the amount to 0 removes it from the fridge.
 *
 * "Remove" is a soft delete (qty = 0), not a DELETE: cook_log_items points at items,
 * so a real delete would fail for anything that was ever cooked with.
 * Every query filters by id AND owner, so one fridge can't edit the other's items
 * by POSTing a different id.
 */
export async function updateItem(_prev: ItemState, form: FormData): Promise<ItemState> {
  const owner = String(form.get("owner"));
  const id = Number(form.get("id"));
  if (!isUser(owner) || !Number.isInteger(id)) return { error: "ข้อมูลไม่ถูกต้อง" };

  const values = {
    qty: String(form.get("qty") ?? ""),
    unit: String(form.get("unit") ?? ""),
    storage: String(form.get("storage") ?? ""),
  };

  let patch: { qty: number; storage?: string };
  if (form.get("remove")) {
    patch = { qty: 0 };
  } else {
    // An empty box is not 0: Number("") is 0, which would silently remove the item.
    // Removing goes through the "หมดแล้ว / ลบ" button (with a confirm) only.
    const raw = Number(values.qty);
    if (values.qty.trim() === "" || !(raw > 0)) {
      return { error: "ใส่จำนวนที่เหลือ (ถ้าหมดแล้วกดปุ่ม หมดแล้ว / ลบ)", values };
    }
    const storage = values.storage;
    patch = {
      qty: form.get("unit") === "kg" ? raw * 1000 : raw,
      ...(storage === "fridge" || storage === "freezer" ? { storage } : {}),
    };
  }

  const { data, error } = await db
    .from("items").update(patch).eq("id", id).eq("owner", owner).select("id");
  if (error) return { error: `บันทึกไม่ได้: ${error.message}`, values };
  if (!data?.length) return { error: "ไม่เจอของชิ้นนี้ในตู้ของคุณ", values };

  revalidatePath(`/${owner}`);
  return { done: true };
}

/**
 * Look up a scanned barcode on Open Food Facts (free, crowd-sourced: Thai products are hit or miss).
 * Runs on the server so the request carries our own User-Agent, as their API asks.
 * https://openfoodfacts.github.io/openfoodfacts-server/api/
 */
export async function lookupBarcode(code: string): Promise<ScannedProduct | { error: string }> {
  if (!isBarcode(code)) return { error: "บาร์โค้ดไม่ถูกต้อง" };
  try {
    const res = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=product_name,product_name_th,product_name_en,quantity`,
      { headers: { "User-Agent": "InsideMyFridge/0.1 (personal project)" }, signal: AbortSignal.timeout(8000) },
    );
    if (res.status === 404) return { error: `ไม่เจอสินค้า ${code} ในฐานข้อมูล พิมพ์ชื่อเองได้เลย` };
    if (!res.ok) return { error: `ค้นหาไม่ได้ (${res.status})` };
    const body = (await res.json()) as { status?: number; product?: OffProduct };
    // An unknown code comes back as 200 with status 0, not as a 404.
    if (body.status !== 1 || !body.product) return { error: `ไม่เจอสินค้า ${code} ในฐานข้อมูล พิมพ์ชื่อเองได้เลย` };
    return toScanned(body.product) ?? { error: `เจอบาร์โค้ด ${code} แต่ไม่มีชื่อสินค้า พิมพ์ชื่อเองได้เลย` };
  } catch {
    return { error: "ค้นหาไม่ได้ ลองใหม่อีกครั้ง" };
  }
}
