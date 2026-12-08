import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/supabase";
import { isUser, type Username } from "@/lib/users";
import { cook } from "@/lib/cook";
import type { Item, Recipe, UsedIngredient } from "@/lib/types";

// "Cook this": enter how much of each item was USED, then deduct it from the fridge(s).
export default async function CookPage({ params, searchParams }: PageProps<"/[user]/cook/[recipeId]">) {
  const { user, recipeId } = await params;
  if (!isUser(user)) notFound();
  const me: Username = user;
  const combined = (await searchParams).combined === "1";

  const { data: recipe } = await db.from("recipes").select("*").eq("id", recipeId).single<Recipe>();
  if (!recipe) notFound();

  const itemsQuery = db.from("items").select("*").gt("qty", 0).order("added_at");
  const { data } = combined ? await itemsQuery : await itemsQuery.eq("owner", user);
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
    redirect(`/${user}`);
  }

  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-6 p-6">
      <h1 className="text-2xl font-semibold">ทำ {recipe.name}</h1>
      {recipe.image_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`${recipe.image_url}/medium`} alt="" className="w-full max-w-sm rounded-lg" />
      )}

      <section>
        <h2 className="font-medium">วัตถุดิบในสูตร</h2>
        <ul className="list-disc pl-6 text-sm opacity-80">
          {recipe.ingredients.map((i, n) => (
            <li key={n}>
              {i.name} {i.measure ?? (i.qty != null ? `${i.qty} ${i.unit === "piece" ? "ชิ้น" : i.unit}` : "")}
            </li>
          ))}
        </ul>
      </section>

      {recipe.instructions && (
        <section>
          <h2 className="font-medium">วิธีทำ</h2>
          <p className="whitespace-pre-line text-sm">{recipe.instructions}</p>
        </section>
      )}

      <h2 className="font-medium">ใช้ของในตู้ไปเท่าไหร่?</h2>
      <form action={submit} className="flex flex-col gap-2">
        {items.map((i) => (
          <label key={i.id} className="flex items-center gap-2">
            <span className="flex-1">
              {i.name} <span className="text-sm opacity-60">(มี {i.qty}{i.unit} · ตู้ {i.owner})</span>
            </span>
            <input name={`qty-${i.id}`} type="number" step="any" min="0" placeholder="0" className="w-24 rounded border px-2 py-1" />
            {/* units are locked to what's compatible with the item */}
            <select name={`unit-${i.id}`} className="rounded border px-1">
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
        <button className="mt-4 rounded bg-black px-4 py-2 text-white dark:bg-white dark:text-black">
          ทำเสร็จแล้ว ✅ หักออกจากตู้
        </button>
      </form>
    </main>
  );
}
