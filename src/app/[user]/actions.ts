"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/supabase";
import { isUser } from "@/lib/users";

export type AddState = { error?: string; added?: string };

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
