"use client";

import { useActionState, useEffect, useRef, useTransition } from "react";
import { addAlias, removeAlias, setEquipment, type SettingsState } from "./actions";

const field =
  "h-10 rounded-xl border border-line bg-card px-3 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15";

// A pill you tap to say "I have this" / "I don't".
export function EquipmentToggle({ type, label, on }: { type: string; label: string; on: boolean }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={pending}
      onClick={() => start(async () => {
        const res = await setEquipment(type, !on);
        if (res.error) alert(res.error);
      })}
      className={`rounded-full border px-4 py-2 text-sm transition disabled:opacity-50 ${
        on
          ? "border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-200"
          : "border-line bg-card text-faint line-through"
      }`}
    >
      {label}
    </button>
  );
}

export function AliasChip({ thai, english }: { thai: string; english: string }) {
  const [pending, start] = useTransition();
  return (
    <span className={`inline-flex items-center gap-1 rounded-full bg-subtle py-1 pl-3 pr-1 text-sm ${pending ? "opacity-50" : ""}`}>
      {english}
      <button
        type="button"
        aria-label={`ลบ ${english}`}
        disabled={pending}
        onClick={() => start(async () => {
          const res = await removeAlias(thai, english);
          if (res.error) alert(res.error);
        })}
        className="grid h-5 w-5 place-items-center rounded-full text-faint hover:bg-line hover:text-ink"
      >
        ×
      </button>
    </span>
  );
}

export function AliasForm({ thai }: { thai?: string }) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(addAlias, {});
  const thaiInput = useRef<HTMLInputElement>(null);
  const englishInput = useRef<HTMLInputElement>(null);
  // Keep what was typed when adding fails (React resets the form after every action).
  useEffect(() => {
    if (!state.values) return;
    if (thaiInput.current) thaiInput.current.value = state.values.thai;
    if (englishInput.current) englishInput.current.value = state.values.english;
  }, [state]);
  return (
    <form action={action} className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <input ref={thaiInput} name="thai" defaultValue={thai} placeholder="ชื่อไทย เช่น หมูบด" required className={`${field} min-w-0 flex-1`} />
        <input ref={englishInput} name="english" placeholder="english เช่น minced pork" required className={`${field} min-w-0 flex-1`} />
        <button
          disabled={pending}
          className="h-10 rounded-xl bg-btn px-4 text-sm text-btn-ink transition hover:bg-btn-hover disabled:opacity-60"
        >
          {pending ? "…" : "+ เพิ่ม"}
        </button>
      </div>
      {state.error && <p className="text-sm text-red-700 dark:text-red-300">⚠️ {state.error}</p>}
      {state.ok && !pending && <p className="text-sm text-emerald-700 dark:text-emerald-300">✓ {state.ok}</p>}
    </form>
  );
}
