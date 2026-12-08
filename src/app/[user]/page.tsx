import Link from "next/link";
import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/supabase";
import { isUser } from "@/lib/users";
import type { Item } from "@/lib/types";

// My fridge: list + add form.
export default async function FridgePage({ params }: PageProps<"/[user]">) {
  const { user } = await params;
  if (!isUser(user)) notFound();

  const { data } = await db
    .from("items").select("*").eq("owner", user).gt("qty", 0).order("added_at");
  const items = (data ?? []) as Item[];

  async function addItem(form: FormData) {
    "use server";
    const unit = String(form.get("unit"));
    const qty = Number(form.get("qty"));
    await db.from("items").insert({
      owner: user,
      name: String(form.get("name")).trim(),
      qty: unit === "kg" ? qty * 1000 : qty,         // store kg as g
      unit: unit === "kg" ? "g" : unit,
      storage: String(form.get("storage")),
    });
    revalidatePath(`/${user}`);
  }

  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-6 p-6">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">ตู้เย็นของ {user} 🧊</h1>
        <nav className="flex gap-4 text-sm underline">
          <Link href={`/${user}/menu`}>เมนูแนะนำ</Link>
          <Link href="/">เปลี่ยนคน</Link>
        </nav>
      </header>

      <ul className="flex flex-col gap-2">
        {items.map((i) => (
          <li key={i.id} className="flex justify-between rounded-lg border px-4 py-2">
            <span>{i.name}</span>
            <span className="opacity-70">
              {i.qty} {i.unit} · {i.storage}
            </span>
          </li>
        ))}
        {!items.length && <li className="opacity-60">ยังไม่มีของในตู้</li>}
      </ul>

      <form action={addItem} className="flex flex-wrap gap-2">
        <input name="name" placeholder="หมูบด" required className="flex-1 rounded border px-3 py-2" />
        <input name="qty" type="number" step="any" min="0" required className="w-24 rounded border px-3 py-2" />
        <select name="unit" className="rounded border px-2">
          <option value="g">g</option>
          <option value="kg">kg</option>
          <option value="piece">ชิ้น</option>
        </select>
        <select name="storage" className="rounded border px-2">
          <option value="fridge">ตู้เย็น</option>
          <option value="freezer">ฟรีซ</option>
        </select>
        <button className="rounded bg-black px-4 py-2 text-white dark:bg-white dark:text-black">เพิ่ม</button>
      </form>
    </main>
  );
}
