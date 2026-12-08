import Link from "next/link";
import { notFound } from "next/navigation";
import { isUser } from "@/lib/users";
import { suggestMenus } from "@/lib/menu-data";

const LEVEL: Record<string, string> = { easy: "😴 easy", advanced: "🔥 advanced", unknown: "🌍 imported" };

// Recommended menus. Combined mode is the ?combined=1 toggle.
export default async function MenuPage({ params, searchParams }: PageProps<"/[user]/menu">) {
  const { user } = await params;
  if (!isUser(user)) notFound();
  const combined = (await searchParams).combined === "1";

  const suggestions = (await suggestMenus(user, combined)).slice(0, 30);

  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-6 p-6">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">เมนูแนะนำ 🍳</h1>
        <Link
          href={`/${user}/menu${combined ? "" : "?combined=1"}`}
          className="rounded-full border px-4 py-1 text-sm"
        >
          🔀 Combined: {combined ? "ON" : "OFF"}
        </Link>
      </header>

      <ul className="flex flex-col gap-3">
        {suggestions.map((s) => (
          <li key={s.recipe.id} className="flex gap-4 rounded-lg border p-4">
            {s.recipe.image_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`${s.recipe.image_url}/small`} alt="" className="h-16 w-16 rounded object-cover" />
            )}
            <div className="flex flex-col gap-1">
              <Link
                href={`/${user}/cook/${s.recipe.id}${combined ? "?combined=1" : ""}`}
                className="font-medium underline"
              >
                {s.recipe.name}
              </Link>
              <p className="text-sm opacity-70">
                {LEVEL[s.recipe.level]}
                {s.recipe.area && ` · ${s.recipe.area}`}
                {s.recipe.dishes_to_wash != null && ` · ล้าง ${s.recipe.dishes_to_wash} ชิ้น`}
              </p>
              <p className="text-sm">
                {s.sources.map((x) => `${x.ingredient} ← ${x.item.owner}`).join(" · ")}
              </p>
              {!!s.missing.length && <p className="text-sm text-red-500">ขาด: {s.missing.join(", ")}</p>}
            </div>
          </li>
        ))}
        {!suggestions.length && <li className="opacity-60">ยังไม่มีเมนูที่ทำได้จากของในตู้ 🤔</li>}
      </ul>

      <footer className="flex justify-between text-sm">
        <Link href={`/${user}`} className="underline">← กลับตู้เย็น</Link>
        <span className="opacity-60">
          Imported recipes from <a href="https://www.themealdb.com" className="underline">TheMealDB</a>
        </span>
      </footer>
    </main>
  );
}
