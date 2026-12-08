"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Tabs in the top bar. Client component only to highlight the current tab.
export function Nav({ user }: { user: string }) {
  const path = usePathname();
  const tabs = [
    { href: `/${user}`, label: "🧊 ตู้เย็น", active: path === `/${user}` },
    { href: `/${user}/menu`, label: "🍳 เมนู", active: path.startsWith(`/${user}/menu`) || path.startsWith(`/${user}/cook`) },
    { href: `/${user}/history`, label: "📖 ประวัติ", active: path.startsWith(`/${user}/history`) },
    { href: `/${user}/settings`, label: "⚙️", title: "ตั้งค่า", active: path.startsWith(`/${user}/settings`) },
  ];

  return (
    <nav className="flex rounded-full bg-zinc-100 p-1 text-sm">
      {tabs.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          title={"title" in t ? t.title : undefined}
          className={`rounded-full px-2.5 py-1.5 transition sm:px-4 ${
            t.active ? "bg-white font-medium shadow-sm" : "text-zinc-500 hover:text-zinc-900"
          }`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
