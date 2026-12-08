import Link from "next/link";
import type { Username } from "@/lib/users";
import { loadIngredientThai, suggestMenus } from "@/lib/menu-data";
import { recipeTitle } from "@/lib/format";

const LEVEL: Record<string, { text: string; cls: string }> = {
  easy: { text: "😴 ง่าย", cls: "bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300" },
  advanced: { text: "🔥 จริงจัง", cls: "bg-orange-50 dark:bg-orange-500/15 text-orange-700 dark:text-orange-300" },
  unknown: { text: "🌍 ต่างชาติ", cls: "bg-violet-50 dark:bg-violet-500/15 text-violet-700 dark:text-violet-300" },
};

// Recommended menus. Combined mode is the ?combined=1 toggle.
export default async function MenuPage({ params, searchParams }: PageProps<"/[user]/menu">) {
  const user = (await params).user as Username; // checked in layout
  const combined = (await searchParams).combined === "1";

  const [all, thai] = await Promise.all([suggestMenus(user, combined), loadIngredientThai()]);
  const suggestions = all.slice(0, 30);
  const th = (name: string) => thai.get(name.toLowerCase()) ?? name;
  const ready = suggestions.filter((s) => !s.missing.length).length;

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">วันนี้กินอะไรดี</h1>
          <p className="mt-1 text-muted">ทำได้เลย {ready} เมนู จากของที่มี</p>
        </div>

        <div className="flex rounded-full bg-subtle p-1 text-sm">
          <Link
            href={`/${user}/menu`}
            className={`rounded-full px-4 py-1.5 transition ${!combined ? "bg-card font-medium shadow-sm" : "text-muted"}`}
          >
            ตู้ฉัน
          </Link>
          <Link
            href={`/${user}/menu?combined=1`}
            className={`rounded-full px-4 py-1.5 transition ${combined ? "bg-card font-medium shadow-sm" : "text-muted"}`}
          >
            🔀 รวมสองตู้
          </Link>
        </div>
      </section>

      <ul className="grid gap-3 sm:grid-cols-2">
        {suggestions.map((s) => {
          const lv = LEVEL[s.recipe.level];
          const { title, subtitle } = recipeTitle(s.recipe);
          return (
            <li key={s.recipe.id}>
              <Link
                href={`/${user}/cook/${s.recipe.id}${combined ? "?combined=1" : ""}`}
                className="group flex h-full gap-4 rounded-2xl border border-line bg-card p-3 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                {s.recipe.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`${s.recipe.image_url}/small`}
                    alt=""
                    loading="lazy"
                    className="h-20 w-20 shrink-0 rounded-xl object-cover"
                  />
                ) : (
                  <div className="grid h-20 w-20 shrink-0 place-items-center rounded-xl bg-subtle text-3xl">🍳</div>
                )}
                <div className="flex min-w-0 flex-col gap-1.5">
                  <div>
                    <p className="font-medium leading-snug group-hover:text-emerald-700 dark:group-hover:text-emerald-300">{title}</p>
                    {subtitle && <p className="truncate text-xs text-faint">{subtitle}</p>}
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-xs">
                    <span className={`rounded-full px-2 py-0.5 ${lv.cls}`}>{lv.text}</span>
                    {s.recipe.area && <span className="rounded-full bg-subtle px-2 py-0.5">{s.recipe.area}</span>}
                    {s.recipe.dishes_to_wash != null && (
                      <span className="rounded-full bg-subtle px-2 py-0.5">🧽 ล้าง {s.recipe.dishes_to_wash}</span>
                    )}
                  </div>
                  {s.missing.length ? (
                    <p className="truncate text-xs text-red-600 dark:text-red-400">ขาด {s.missing.map(th).join(", ")}</p>
                  ) : (
                    <p className="text-xs text-emerald-700 dark:text-emerald-300">✓ ของครบ</p>
                  )}
                </div>
              </Link>
            </li>
          );
        })}
      </ul>

      {!suggestions.length && (
        <div className="rounded-2xl border border-dashed border-line-strong p-10 text-center text-muted">
          ยังไม่มีเมนูที่ทำได้จากของในตู้ ลองเพิ่มของก่อน 🤔
        </div>
      )}

      <p className="text-center text-xs text-faint">
        สูตรต่างชาติจาก <a href="https://www.themealdb.com" className="underline">TheMealDB</a>
      </p>
    </div>
  );
}
