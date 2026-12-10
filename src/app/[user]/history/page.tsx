import Link from "next/link";
import { db } from "@/lib/supabase";
import type { Username } from "@/lib/users";
import { formatQty } from "@/lib/format";
import type { Unit } from "@/lib/types";

type Log = {
  id: number;
  combined: boolean;
  cooked_at: string;
  recipes: { id: number; name: string; name_th?: string | null; image_url: string | null } | null;
  cook_log_items: { qty_used: number; unit: Unit; items: { name: string; owner: string } | null }[];
};

const dateFmt = new Intl.DateTimeFormat("th-TH", {
  weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
  timeZone: "Asia/Bangkok",
});

const monthFmt = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", timeZone: "Asia/Bangkok" });

// What I cooked, newest first, and what each meal took out of the fridge.
export default async function HistoryPage({ params }: PageProps<"/[user]/history">) {
  const user = (await params).user as Username; // checked in layout

  // Start of this month in Thai time, e.g. "2026-12-01T00:00:00+07:00" (the server runs in UTC).
  const monthStart = `${monthFmt.format(new Date())}-01T00:00:00+07:00`;

  const [{ data, error }, { count }] = await Promise.all([
    db
      .from("cook_logs")
      .select("id, combined, cooked_at, recipes(*), cook_log_items(qty_used, unit, items(name, owner))")
      .eq("cooked_by", user)
      .order("cooked_at", { ascending: false })
      .limit(50),
    // Counted in the database, so it stays right past the 50 meals shown.
    db
      .from("cook_logs")
      .select("id", { count: "exact", head: true })
      .eq("cooked_by", user)
      .gte("cooked_at", monthStart),
  ]);
  const logs = (data ?? []) as unknown as Log[];
  const thisMonth = count ?? 0;

  return (
    <div className="flex flex-col gap-8">
      <section>
        <h1 className="text-3xl font-semibold tracking-tight">ประวัติการทำอาหาร</h1>
        <p className="mt-1 text-muted">เดือนนี้ทำไปแล้ว {thisMonth} มื้อ 👏</p>
      </section>

      {error && (
        <p className="rounded-2xl bg-red-50 dark:bg-red-500/15 p-4 text-sm text-red-700 dark:text-red-300">⚠️ โหลดข้อมูลไม่ได้: {error.message}</p>
      )}

      <ol className="flex flex-col gap-3">
        {logs.map((l) => (
          <li key={l.id} className="flex gap-4 rounded-2xl border border-line bg-card p-4 shadow-sm">
            {l.recipes?.image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`${l.recipes.image_url}/small`} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
            ) : (
              <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-subtle text-2xl">🍳</div>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                {l.recipes ? (
                  <Link href={`/${user}/cook/${l.recipes.id}`} className="font-medium hover:text-emerald-700 dark:hover:text-emerald-300">
                    {l.recipes.name_th ?? l.recipes.name}
                  </Link>
                ) : (
                  <span className="font-medium">(สูตรถูกลบ)</span>
                )}
                <span className="text-xs text-muted">{dateFmt.format(new Date(l.cooked_at))}</span>
              </div>
              <p className="mt-1 text-sm text-muted">
                {l.cook_log_items.length
                  ? l.cook_log_items
                      .map((x) => `${x.items?.name ?? "?"} ${formatQty(Number(x.qty_used), x.unit)}${l.combined && x.items ? ` (${x.items.owner})` : ""}`)
                      .join(" · ")
                  : "ไม่ได้หักของจากตู้"}
              </p>
              {l.combined && <span className="mt-1 inline-block rounded-full bg-violet-50 dark:bg-violet-500/15 px-2 py-0.5 text-xs text-violet-700 dark:text-violet-300">🔀 รวมสองตู้</span>}
            </div>
          </li>
        ))}
      </ol>

      {!logs.length && !error && (
        <div className="rounded-2xl border border-dashed border-line-strong p-10 text-center text-muted">
          ยังไม่เคยทำอะไรเลย ไปดู <Link href={`/${user}/menu`} className="underline">เมนูแนะนำ</Link> กัน
        </div>
      )}
    </div>
  );
}
