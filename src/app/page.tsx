import Link from "next/link";
import { USERS } from "@/lib/users";

const EMOJI: Record<string, string> = { bambam: "😎", nano: "🙂" };

// Profile picker. The chosen user lives in the URL (/bambam, /nano), so no login or cookie is needed.
export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-10 p-8">
      <h1 className="text-3xl font-semibold">Who&apos;s cooking? 🍳</h1>
      <div className="flex gap-8">
        {USERS.map((u) => (
          <Link
            key={u}
            href={`/${u}`}
            className="flex w-36 flex-col items-center gap-3 rounded-2xl border p-6 text-lg hover:bg-black/5 dark:hover:bg-white/10"
          >
            <span className="text-6xl">{EMOJI[u]}</span>
            {u}
          </Link>
        ))}
      </div>
    </main>
  );
}
