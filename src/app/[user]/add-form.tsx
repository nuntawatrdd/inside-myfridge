"use client";

import { useActionState } from "react";
import { addItem, type AddState } from "./actions";

const field =
  "h-11 rounded-xl border border-zinc-200 bg-white px-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15";

export function AddForm({ owner }: { owner: string }) {
  const [state, action, pending] = useActionState<AddState, FormData>(addItem, {});

  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="owner" value={owner} />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_6rem_5.5rem_6.5rem]">
        <input name="name" placeholder="เช่น หมูบด" required className={`${field} col-span-2 sm:col-span-1`} />
        <input name="qty" type="number" step="any" min="0" placeholder="500" required className={field} />
        <select name="unit" className={field}>
          <option value="g">g</option>
          <option value="kg">kg</option>
          <option value="piece">ชิ้น</option>
        </select>
        <select name="storage" className={`${field} col-span-2 sm:col-span-1`}>
          <option value="fridge">🧊 ตู้เย็น</option>
          <option value="freezer">❄️ ฟรีซ</option>
        </select>
      </div>

      <button
        disabled={pending}
        className="h-11 rounded-xl bg-zinc-900 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:opacity-60"
      >
        {pending ? "กำลังเพิ่ม…" : "+ เพิ่มเข้าตู้"}
      </button>

      {state.error && (
        <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">⚠️ {state.error}</p>
      )}
      {state.added && !pending && (
        <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700">✓ เพิ่ม {state.added} แล้ว</p>
      )}
    </form>
  );
}
