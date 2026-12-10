import { db } from "@/lib/supabase";
import { selectAll } from "@/lib/select-all";
import type { RecipeIngredient } from "@/lib/types";
import { AliasChip, AliasForm, EquipmentToggle } from "./controls";

const EQUIPMENT_LABEL: Record<string, string> = {
  microwave: "📻 ไมโครเวฟ",
  air_fryer: "🌀 หม้ออบลมร้อน",
  sous_vide: "🌡️ ซูวี",
  induction: "🔌 เตาแม่เหล็กไฟฟ้า",
  ceramic_pan: "🍳 กระทะเซรามิก",
  stainless_pan: "🥘 กระทะสแตนเลส",
  waffle_maker: "🧇 เครื่องทำวาฟเฟิล",
  blender: "🥤 เครื่องปั่น",
};

const card = "rounded-2xl border border-line bg-card p-5 shadow-sm";
const norm = (s: string) => s.trim().toLowerCase();

// Shared kitchen settings: which equipment we own, and Thai → English names for imported recipes.
export default async function SettingsPage() {
  const [equipment, aliases, own, items] = await Promise.all([
    db.from("equipment").select("type"),
    selectAll<{ thai: string; english: string }>("ingredient_aliases", "thai, english", ["thai", "english"]),
    db.from("recipes").select("equipment, ingredients").eq("source", "own"),
    db.from("items").select("name").gt("qty", 0),
  ]);
  const error = equipment.error ?? aliases.error ?? own.error ?? items.error;

  const have = new Set((equipment.data ?? []).map((r) => r.type as string));
  // Every type any recipe needs, plus anything already saved, so nothing is hidden.
  const allTypes = [
    ...new Set([
      ...Object.keys(EQUIPMENT_LABEL),
      ...(own.data ?? []).flatMap((r) => r.equipment as string[]),
      ...have,
    ]),
  ];

  const byThai = new Map<string, string[]>();
  for (const { thai, english } of aliases.data) {
    byThai.set(thai, [...(byThai.get(thai) ?? []), english]);
  }

  // Fridge items the imported recipes can't understand yet: no alias, not an own-recipe ingredient.
  const ownNames = new Set(
    (own.data ?? []).flatMap((r) => (r.ingredients as RecipeIngredient[]).map((i) => norm(i.name))),
  );
  const unmatched = [
    ...new Set((items.data ?? []).map((r) => norm(r.name as string))),
  ].filter((n) => !byThai.has(n) && !ownNames.has(n) && !/^[a-z\s]+$/.test(n));

  return (
    <div className="flex flex-col gap-8">
      <section>
        <h1 className="text-3xl font-semibold tracking-tight">ตั้งค่าครัว</h1>
        <p className="mt-1 text-muted">ใช้ร่วมกันทั้งสองตู้</p>
      </section>

      {error && <p className="rounded-2xl bg-red-50 dark:bg-red-500/15 p-4 text-sm text-red-700 dark:text-red-300">⚠️ โหลดข้อมูลไม่ได้: {error.message}</p>}

      <section className={card}>
        <h2 className="font-medium">อุปกรณ์ที่มี</h2>
        <p className="mb-4 text-sm text-muted">ปิดอันไหน เมนูที่ต้องใช้อันนั้นจะไม่ถูกแนะนำ</p>
        <div className="flex flex-wrap gap-2">
          {allTypes.map((t) => (
            <EquipmentToggle key={t} type={t} label={EQUIPMENT_LABEL[t] ?? t} on={have.has(t)} />
          ))}
        </div>
      </section>

      {unmatched.length > 0 && (
        <section className="rounded-2xl border border-amber-200 dark:border-amber-500/30 bg-amber-50/60 dark:bg-amber-500/10 p-5">
          <h2 className="font-medium">ของในตู้ที่สูตรต่างชาติยังไม่รู้จัก</h2>
          <p className="mb-3 text-sm text-muted">
            เพิ่มชื่ออังกฤษให้ จะได้เจอเมนูจาก TheMealDB มากขึ้น
          </p>
          <div className="flex flex-col gap-4">
            {unmatched.map((n) => (
              <div key={n}>
                <p className="mb-1.5 text-sm font-medium">{n}</p>
                <AliasForm thai={n} />
              </div>
            ))}
          </div>
        </section>
      )}

      <section className={card}>
        <h2 className="font-medium">ชื่อวัตถุดิบ ไทย → อังกฤษ</h2>
        <p className="mb-4 text-sm text-muted">
          ใช้จับคู่ของในตู้กับสูตรต่างชาติ เช่น หมูบด = minced pork (ชื่ออังกฤษตามที่ TheMealDB เขียน)
        </p>
        <AliasForm />
        <ul className="mt-5 divide-y divide-subtle">
          {[...byThai].map(([thai, english]) => (
            <li key={thai} className="flex flex-wrap items-center gap-2 py-2.5">
              <span className="w-28 shrink-0 font-medium">{thai}</span>
              {english.map((e) => <AliasChip key={e} thai={thai} english={e} />)}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
