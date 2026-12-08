export const USERS = ["bambam", "nano"] as const;
export type Username = (typeof USERS)[number];

export function isUser(name: string): name is Username {
  return (USERS as readonly string[]).includes(name);
}
