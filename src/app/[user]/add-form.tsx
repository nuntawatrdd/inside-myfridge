"use client";

import { useActionState, useCallback, useEffect, useRef, useState, useTransition } from "react";
import { addItem, lookupBarcode, type AddState } from "./actions";
import { Scanner } from "./scanner";

const field =
  "h-11 rounded-xl border border-line bg-card px-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15";

export function AddForm({ owner }: { owner: string }) {
  const [state, action, pending] = useActionState<AddState, FormData>(addItem, {});
  const [scanning, setScanning] = useState(false);
  const [scanMsg, setScanMsg] = useState<{ ok: boolean; text: string }>();
  const [looking, startLookup] = useTransition();
  const name = useRef<HTMLInputElement>(null);
  const qty = useRef<HTMLInputElement>(null);
  const unit = useRef<HTMLSelectElement>(null);
  const storage = useRef<HTMLSelectElement>(null);

  // Put the values back after a failed add (React has just reset the form).
  useEffect(() => {
    const v = state.values;
    if (!v) return;
    if (name.current) name.current.value = v.name;
    if (qty.current) qty.current.value = v.qty;
    if (unit.current) unit.current.value = v.unit;
    if (storage.current) storage.current.value = v.storage;
  }, [state]);

  // Scanned → look the product up → fill in the form. The user still checks and presses add.
  const onDetected = useCallback((code: string) => {
    setScanning(false);
    startLookup(async () => {
      const res = await lookupBarcode(code);
      if ("error" in res) {
        setScanMsg({ ok: false, text: res.error });
        name.current?.focus();
        return;
      }
      if (name.current) name.current.value = res.name;
      if (res.qty != null && qty.current) qty.current.value = String(res.qty);
      if (res.unit && unit.current) unit.current.value = res.unit;
      setScanMsg({ ok: true, text: `เจอ "${res.name}" เช็กจำนวนแล้วกดเพิ่มได้เลย` });
      qty.current?.focus();
    });
  }, []);

  return (
    <form action={action} onSubmit={() => setScanMsg(undefined)} className="flex flex-col gap-3">
      <input type="hidden" name="owner" value={owner} />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_6rem_5.5rem_6.5rem]">
        <div className="col-span-2 flex gap-2 sm:col-span-1">
          <input ref={name} name="name" placeholder="เช่น หมูบด" required className={`${field} min-w-0 flex-1`} />
          <button
            type="button"
            onClick={() => setScanning(true)}
            disabled={looking}
            title="สแกนบาร์โค้ด"
            aria-label="สแกนบาร์โค้ด"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-line bg-card text-lg transition hover:border-line-strong disabled:opacity-50"
          >
            {looking ? "…" : "📷"}
          </button>
        </div>
        <input ref={qty} name="qty" type="number" step="any" min="0" placeholder="500" required className={field} />
        <select ref={unit} name="unit" className={field}>
          <option value="g">g</option>
          <option value="kg">kg</option>
          <option value="piece">ชิ้น</option>
        </select>
        <select ref={storage} name="storage" className={`${field} col-span-2 sm:col-span-1`}>
          <option value="fridge">🧊 ตู้เย็น</option>
          <option value="freezer">❄️ ฟรีซ</option>
        </select>
      </div>

      <button
        disabled={pending}
        className="h-11 rounded-xl bg-btn text-sm font-medium text-btn-ink transition hover:bg-btn-hover disabled:opacity-60"
      >
        {pending ? "กำลังเพิ่ม…" : "+ เพิ่มเข้าตู้"}
      </button>

      {scanMsg && (
        <p className={`rounded-xl px-3 py-2 text-sm ${scanMsg.ok ? "bg-sky-50 dark:bg-sky-500/15 text-sky-800 dark:text-sky-200" : "bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-200"}`}>
          {scanMsg.ok ? "📦" : "🤷"} {scanMsg.text}
        </p>
      )}
      {state.error && (
        <p className="rounded-xl bg-red-50 dark:bg-red-500/15 px-3 py-2 text-sm text-red-700 dark:text-red-300">⚠️ {state.error}</p>
      )}
      {state.added && !pending && (
        <p className="rounded-xl bg-emerald-50 dark:bg-emerald-500/15 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-300">✓ เพิ่ม {state.added} แล้ว</p>
      )}

      {scanning && <Scanner onDetected={onDetected} onClose={() => setScanning(false)} />}
    </form>
  );
}
