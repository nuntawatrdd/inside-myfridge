"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Tabs in the top bar. Client component only to highlight the current tab.
export function Nav({ user }: { user: string }) {
  const path = usePathname();
  const tabs = [
    { href: `/${user}`, label: "🧊 ตู้เย็น", active: path === `/${user}` },
    { href: `/${user}/menu`, label: "🍳 เมนู", active: path.startsWith(`/${user}/menu`) || path.startsWith(`/${user}/cook`) },
  ];

  return (
    <nav className="flex rounded-full bg-zinc-100 p-1 text-sm">
      {tabs.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          className={`rounded-full px-4 py-1.5 transition ${
            t.active ? "bg-white font-medium shadow-sm" : "text-zinc-500 hover:text-zinc-900"
          }`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
