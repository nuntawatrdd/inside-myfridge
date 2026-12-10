"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/supabase";

export type SettingsState = { error?: string; ok?: string; values?: { thai: string; english: string } };

// Equipment and aliases are shared by both fridges, so every user page can change.
function refresh() {
  revalidatePath("/", "layout");
}

export async function setEquipment(type: string, on: boolean): Promise<SettingsState> {
  const t = type.trim();
  if (!/^[a-z_]{2,40}$/.test(t)) return { error: "ชื่ออุปกรณ์ไม่ถูกต้อง" };
  const { error } = on
    ? await db.from("equipment").upsert({ type: t })
    : await db.from("equipment").delete().eq("type", t);
  if (error) return { error: error.message };
  refresh();
  return {};
}

export async function addAlias(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  const thai = String(form.get("thai") ?? "").trim().toLowerCase();
  const english = String(form.get("english") ?? "").trim().toLowerCase();
  const values = { thai, english };
  if (!thai || !english) return { error: "ใส่ทั้งชื่อไทยและอังกฤษ", values };
  if (thai.length > 60 || english.length > 60) return { error: "ชื่อยาวเกินไป", values };

  const { error } = await db.from("ingredient_aliases").upsert({ thai, english });
  if (error) return { error: error.message, values };
  refresh();
  return { ok: `${thai} → ${english}` };
}

export async function removeAlias(thai: string, english: string): Promise<SettingsState> {
  const { error } = await db.from("ingredient_aliases").delete().eq("thai", thai).eq("english", english);
  if (error) return { error: error.message };
  refresh();
  return {};
}
