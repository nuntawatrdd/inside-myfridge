import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/supabase";
import type { Username } from "@/lib/users";
import { cook } from "@/lib/cook";
import { formatQty, recipeTitle } from "@/lib/format";
import { loadIngredientThai } from "@/lib/menu-data";
import type { Item, Recipe, UsedIngredient } from "@/lib/types";
import { SubmitButton } from "./submit-button";

const card = "rounded-2xl border border-line bg-card p-5 shadow-sm";

// "Cook this": enter how much of each item was USED, then deduct it from the fridge(s).
export default async function CookPage({ params, searchParams }: PageProps<"/[user]/cook/[recipeId]">) {
  const { user, recipeId } = await params;
  const me = user as Username; // checked in layout
  const combined = (await searchParams).combined === "1";

  const itemsQuery = db.from("items").select("*").gt("qty", 0).order("added_at");
  const [{ data: recipe }, { data }, thai] = await Promise.all([
    db.from("recipes").select("*").eq("id", recipeId).maybeSingle<Recipe>(),
    combined ? itemsQuery : itemsQuery.eq("owner", me),
    loadIngredientThai(),
  ]);
  if (!recipe) notFound();
  const { title, subtitle } = recipeTitle(recipe);
  const items = (data ?? []) as Item[];

  async function submit(form: FormData) {
    "use server";
    const used: UsedIngredient[] = items
      .map((i) => ({ item: i, raw: Number(form.get(`qty-${i.id}`)), unit: String(form.get(`unit-${i.id}`)) }))
      .filter((x) => x.raw > 0)
      .map((x) => ({
        itemId: x.item.id,
        qtyUsed: x.unit === "kg" ? x.raw * 1000 : x.raw,
        unit: x.item.unit,
      }));
    await cook(recipe!.id, me, combined, used);
    redirect(`/${me}`);
  }

  return (
    <div className="flex flex-col gap-6">
      <Link href={`/${me}/menu${combined ? "?combined=1" : ""}`} className="text-sm text-muted hover:text-ink">
        ← กลับไปเมนู
      </Link>

      <section className="flex flex-col gap-5 sm:flex-row sm:items-center">
        {recipe.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`${recipe.image_url}/medium`} alt="" className="aspect-square w-full rounded-2xl object-cover sm:w-56" />
        ) : (
          <div className="grid aspect-square w-full place-items-center rounded-2xl bg-subtle text-6xl sm:w-56">🍳</div>
        )}
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-1 text-muted">{[subtitle, recipe.area].filter(Boolean).join(" · ")}</p>
        </div>
      </section>

      <section className={card}>
        <h2 className="mb-3 font-medium">วัตถุดิบ</h2>
        <ul className="grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
          {recipe.ingredients.map((i, n) => (
            <li key={n} className="flex justify-between gap-3 border-b border-subtle pb-1.5">
              <span>
                {thai.get(i.name.toLowerCase()) ?? i.name}
                {thai.has(i.name.toLowerCase()) && <span className="ml-1 text-xs text-faint">{i.name}</span>}
              </span>
              <span className="text-muted">
                {i.measure ?? (i.qty != null && i.unit ? formatQty(i.qty, i.unit) : "")}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {(recipe.instructions_th || recipe.instructions) && (
        <section className={card}>
          <h2 className="mb-3 font-medium">วิธีทำ</h2>
          <p className="whitespace-pre-line text-sm leading-relaxed text-ink-soft">
            {recipe.instructions_th ?? recipe.instructions}
          </p>
          {/* Translations are machine-written: keep the original one tap away. */}
          {recipe.instructions_th && recipe.instructions && (
            <details className="mt-4 text-sm">
              <summary className="cursor-pointer text-muted">ดูต้นฉบับภาษาอังกฤษ</summary>
              <p className="mt-2 whitespace-pre-line leading-relaxed text-muted">{recipe.instructions}</p>
            </details>
          )}
        </section>
      )}

      <form action={submit} className={`${card} flex flex-col gap-3`}>
        <div>
          <h2 className="font-medium">ใช้ของในตู้ไปเท่าไหร่?</h2>
          <p className="text-sm text-muted">ใส่เฉพาะของที่ใช้ ที่เหลือเว้นว่างไว้</p>
        </div>
        {items.map((i) => (
          <label key={i.id} className="flex items-center gap-2">
            <span className="flex-1 text-sm">
              {i.name}
              <span className="block text-xs text-muted">
                มี {formatQty(i.qty, i.unit)}{combined && ` · ตู้ ${i.owner}`}
              </span>
            </span>
            <input
              name={`qty-${i.id}`}
              type="number"
              step="any"
              min="0"
              placeholder="0"
              className="h-10 w-24 rounded-xl border border-line px-3 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15"
            />
            {/* units are locked to what's compatible with the item */}
            <select name={`unit-${i.id}`} className="h-10 rounded-xl border border-line bg-card px-2 text-sm">
              {i.unit === "g" ? (
                <>
                  <option value="g">g</option>
                  <option value="kg">kg</option>
                </>
              ) : (
                <option value="piece">ชิ้น</option>
              )}
            </select>
          </label>
        ))}
        {!items.length && <p className="text-sm text-muted">ตู้ว่าง ไม่มีอะไรให้หัก</p>}
        <SubmitButton />
      </form>
    </div>
  );
}
