// These pages read the database on every request (always fresh fridge data),
// so they are allowed to block instead of serving a prerendered shell.
export const instant = false;

export default function UserLayout({ children }: LayoutProps<"/[user]">) {
  return children;
}
