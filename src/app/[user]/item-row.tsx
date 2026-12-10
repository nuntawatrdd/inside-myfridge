"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { updateItem, type ItemState } from "./actions";

type Props = {
  owner: string;
  id: number;
  name: string;
  qty: number;
  unit: "g" | "piece";
  storage: "fridge" | "freezer";
  qtyText: string;   // "1.5 kg", formatted on the server
  ageText: string;   // "เก็บมา 3 วัน"
  badge: { text: string; cls: string };
};

const field =
  "h-9 rounded-lg border border-line bg-card px-2 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15";

// One item in the list. Tap "แก้" to change the amount, move it, or mark it used up.
export function ItemRow(p: Props) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState<ItemState, FormData>(async (prev, form) => {
    const res = await updateItem(prev, form);
    if (res.done) setEditing(false);
    return res;
  }, {});

  // Put the typed values back after a failed save (React resets the form after every action).
  const qty = useRef<HTMLInputElement>(null);
  const unit = useRef<HTMLSelectElement>(null);
  const storage = useRef<HTMLSelectElement>(null);
  useEffect(() => {
    const v = state.values;
    if (!v) return;
    if (qty.current) qty.current.value = v.qty;
    if (unit.current && v.unit) unit.current.value = v.unit;
    if (storage.current && v.storage) storage.current.value = v.storage;
  }, [state]);

  return (
    <li className="px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-medium">{p.name}</p>
          <p className="text-sm text-muted">{p.ageText}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="text-sm tabular-nums text-ink-soft">{p.qtyText}</span>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${p.badge.cls}`}>{p.badge.text}</span>
          <button
            type="button"
            onClick={() => setEditing((e) => !e)}
            className="rounded-lg px-2 py-1 text-sm text-faint transition hover:bg-subtle hover:text-ink"
            aria-expanded={editing}
          >
            {editing ? "ปิด" : "แก้"}
          </button>
        </div>
      </div>

      {editing && (
        <form action={action} className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-subtle/60 p-3">
          <input type="hidden" name="owner" value={p.owner} />
          <input type="hidden" name="id" value={p.id} />
          <input
            ref={qty}
            name="qty"
            type="number"
            required
            step="any"
            min="0"
            defaultValue={p.qty}
            aria-label="จำนวนที่เหลือ"
            className={`${field} w-24`}
          />
          <select ref={unit} name="unit" defaultValue={p.unit} aria-label="หน่วย" className={field}>
            {p.unit === "g" ? (
              <>
                <option value="g">g</option>
                <option value="kg">kg</option>
              </>
            ) : (
              <option value="piece">ชิ้น</option>
            )}
          </select>
          <select ref={storage} name="storage" defaultValue={p.storage} aria-label="ที่เก็บ" className={field}>
            <option value="fridge">🧊 ตู้เย็น</option>
            <option value="freezer">❄️ ฟรีซ</option>
          </select>
          <button
            disabled={pending}
            className="h-9 rounded-lg bg-btn px-3 text-sm text-btn-ink transition hover:bg-btn-hover disabled:opacity-60"
          >
            {pending ? "…" : "บันทึก"}
          </button>
          <button
            name="remove"
            value="1"
            formNoValidate
            disabled={pending}
            onClick={(e) => {
              if (!confirm(`เอา ${p.name} ออกจากตู้?`)) e.preventDefault();
            }}
            className="ml-auto h-9 rounded-lg px-3 text-sm text-red-600 dark:text-red-400 transition hover:bg-red-50 dark:hover:bg-red-500/15 disabled:opacity-60"
          >
            หมดแล้ว / ลบ
          </button>
          {state.error && <p className="w-full text-sm text-red-700 dark:text-red-300">⚠️ {state.error}</p>}
        </form>
      )}
    </li>
  );
}
