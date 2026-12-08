import Link from "next/link";
import { notFound } from "next/navigation";
import { isUser } from "@/lib/users";
import { EMOJI } from "@/lib/format";
import { Nav } from "./nav";

// These pages read the database on every request (always fresh fridge data),
// so they are allowed to block instead of serving a prerendered shell.
export const instant = false;

export default async function UserLayout({ children, params }: LayoutProps<"/[user]">) {
  const { user } = await params;
  if (!isUser(user)) notFound();

  return (
    <>
      <header className="sticky top-0 z-10 border-b border-line bg-page/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-3 px-4">
          <Link href={`/${user}`} className="hidden font-semibold tracking-tight sm:block">
            inside<span className="text-emerald-600 dark:text-emerald-400">my</span>fridge
          </Link>
          <Nav user={user} />
          <Link
            href="/"
            title="เปลี่ยนคน"
            className="flex items-center gap-2 rounded-full border border-line bg-card p-1 text-sm sm:pr-3 transition hover:border-line-strong"
          >
            <span className="grid h-7 w-7 place-items-center rounded-full bg-subtle">{EMOJI[user]}</span>
            <span className="hidden sm:inline">{user}</span>
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">{children}</main>
    </>
  );
}
