"use client";

import { useFormStatus } from "react-dom";

export function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      disabled={pending}
      className="h-12 rounded-xl bg-emerald-600 font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
    >
      {pending ? "กำลังหักของออกจากตู้…" : "ทำเสร็จแล้ว ✓ หักออกจากตู้"}
    </button>
  );
}
