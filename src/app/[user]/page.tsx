import { db } from "@/lib/supabase";
import type { Username } from "@/lib/users";
import type { Item } from "@/lib/types";
import { daysSince, formatQty, freshness, type Freshness } from "@/lib/format";
import { AddForm } from "./add-form";

const BADGE: Record<Freshness, { text: string; cls: string }> = {
  fresh: { text: "สด", cls: "bg-emerald-50 text-emerald-700" },
  soon: { text: "ใช้เร็ว ๆ", cls: "bg-amber-50 text-amber-700" },
  old: { text: "นานแล้ว", cls: "bg-red-50 text-red-700" },
};

// My fridge: stats, add form, items grouped by fridge / freezer.
export default async function FridgePage({ params }: PageProps<"/[user]">) {
  const user = (await params).user as Username; // checked in layout

  const { data, error } = await db
    .from("items").select("*").eq("owner", user).gt("qty", 0).order("added_at");
  const items = (data ?? []) as Item[];
  const fridge = items.filter((i) => i.storage === "fridge");
  const freezer = items.filter((i) => i.storage === "freezer");
  const urgent = items.filter((i) => freshness(i) !== "fresh").length;

  return (
    <div className="flex flex-col gap-8">
      <section>
        <h1 className="text-3xl font-semibold tracking-tight">ตู้เย็นของ {user}</h1>
        <p className="mt-1 text-zinc-500">ของเก่าอยู่บนสุด ใช้ก่อนนะ</p>
      </section>

      {error && (
        <p className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">
          ⚠️ โหลดข้อมูลไม่ได้: {error.message}
        </p>
      )}

      <section className="grid grid-cols-3 gap-3">
        <Stat label="ทั้งหมด" value={items.length} />
        <Stat label="ในฟรีซ" value={freezer.length} />
        <Stat label="ควรใช้ก่อน" value={urgent} highlight={urgent > 0} />
      </section>

      <section className="rounded-2xl border border-zinc-200/70 bg-white p-5 shadow-sm">
        <h2 className="mb-3 font-medium">เพิ่มของเข้าตู้</h2>
        <AddForm owner={user} />
      </section>

      <ItemGroup title="🧊 ตู้เย็น" items={fridge} />
      <ItemGroup title="❄️ ช่องฟรีซ" items={freezer} />

      {!items.length && !error && (
        <div className="rounded-2xl border border-dashed border-zinc-300 p-10 text-center text-zinc-500">
          ตู้ยังว่างอยู่ ลองเพิ่มของชิ้นแรกดู 🥚
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, highlight }: { label: string; value: number; highlight?: boolean }) {
  return (
    <div className="rounded-2xl border border-zinc-200/70 bg-white p-4 shadow-sm">
      <p className={`text-2xl font-semibold ${highlight ? "text-amber-600" : ""}`}>{value}</p>
      <p className="text-sm text-zinc-500">{label}</p>
    </div>
  );
}

function ItemGroup({ title, items }: { title: string; items: Item[] }) {
  if (!items.length) return null;
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-sm font-medium text-zinc-500">{title} · {items.length}</h2>
      <ul className="divide-y divide-zinc-100 overflow-hidden rounded-2xl border border-zinc-200/70 bg-white shadow-sm">
        {items.map((i) => {
          const b = BADGE[freshness(i)];
          const d = daysSince(i.added_at);
          return (
            <li key={i.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div>
                <p className="font-medium">{i.name}</p>
                <p className="text-sm text-zinc-500">{d === 0 ? "เพิ่มวันนี้" : `เก็บมา ${d} วัน`}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm tabular-nums text-zinc-700">{formatQty(i.qty, i.unit)}</span>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${b.cls}`}>{b.text}</span>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
