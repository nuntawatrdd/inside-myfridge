"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/supabase";
import { isUser } from "@/lib/users";

export type AddState = { error?: string; added?: string };
export type ItemState = { error?: string; done?: boolean };

// Add one item to a fridge. Returns the error instead of failing silently.
export async function addItem(_prev: AddState, form: FormData): Promise<AddState> {
  const owner = String(form.get("owner"));
  const name = String(form.get("name") ?? "").trim();
  const unit = String(form.get("unit"));
  const qty = Number(form.get("qty"));
  const storage = String(form.get("storage"));

  if (!isUser(owner)) return { error: "ไม่รู้จัก user นี้" };
  if (!name) return { error: "ใส่ชื่อของด้วย" };
  if (!(qty > 0)) return { error: "จำนวนต้องมากกว่า 0" };

  const { error } = await db.from("items").insert({
    owner,
    name,
    qty: unit === "kg" ? qty * 1000 : qty, // store kg as g
    unit: unit === "kg" ? "g" : unit,
    storage,
  });
  if (error) return { error: `บันทึกไม่ได้: ${error.message}` };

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

  let patch: { qty: number; storage?: string };
  if (form.get("remove")) {
    patch = { qty: 0 };
  } else {
    const raw = Number(form.get("qty"));
    if (!(raw >= 0)) return { error: "จำนวนต้องเป็นตัวเลข 0 ขึ้นไป" };
    const storage = String(form.get("storage"));
    patch = {
      qty: form.get("unit") === "kg" ? raw * 1000 : raw,
      ...(storage === "fridge" || storage === "freezer" ? { storage } : {}),
    };
  }

  const { data, error } = await db
    .from("items").update(patch).eq("id", id).eq("owner", owner).select("id");
  if (error) return { error: `บันทึกไม่ได้: ${error.message}` };
  if (!data?.length) return { error: "ไม่เจอของชิ้นนี้ในตู้ของคุณ" };

  revalidatePath(`/${owner}`);
  return { done: true };
}
