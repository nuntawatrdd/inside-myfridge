import Link from "next/link";
import { USERS } from "@/lib/users";
import { EMOJI } from "@/lib/format";

// Profile picker. The chosen user lives in the URL (/bambam, /nano), so no login or cookie is needed.
export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-12 p-8">
      <div className="text-center">
        <p className="mb-3 text-sm font-medium tracking-tight text-muted">
          inside<span className="text-emerald-600 dark:text-emerald-400">my</span>fridge
        </p>
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">ใครจะทำกับข้าว?</h1>
        <p className="mt-3 text-muted">เลือกตู้เย็นของคุณ</p>
      </div>

      <div className="flex gap-4">
        {USERS.map((u) => (
          <Link
            key={u}
            href={`/${u}`}
            className="flex w-40 flex-col items-center gap-3 rounded-3xl border border-line bg-card p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
          >
            <span className="grid h-20 w-20 place-items-center rounded-full bg-subtle text-5xl">{EMOJI[u]}</span>
            <span className="font-medium">{u}</span>
          </Link>
        ))}
      </div>
    </main>
  );
}
