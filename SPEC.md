# 🧊 Fridge App: Spec v1

Fridge tracker + menu suggestions for 2 people: **bambam** and **nano**.

## Architecture

```mermaid
flowchart LR
    L[LINE bot] -->|webhook /api/line| API[Next.js on Vercel]
    W[Web /bambam · /nano] --> API
    API <--> DB[(Supabase Postgres<br/>RLS on · server-only key)]
    API -->|reply message| L
```

## Decisions

| Topic | Decision |
|---|---|
| Users | Fixed: `bambam`, `nano` (no register, no password) |
| Web login | Click a profile on `/`; the user is in the URL (`/bambam`, `/nano`) |
| LINE | No claim/link. Every command names a fridge with `@user` |
| Fridges | Separate per user |
| Equipment | Shared by both |
| Menus | `easy` / `advanced` + number of dishes to wash. **Combined** toggle merges both fridges |
| Cooking | Enter amount **used** per item → deducted from each owner's fridge → saved in history |
| Units | Stored as `g` or `piece`. `kg` is converted to `g` on input. `g` and `piece` don't convert |
| Messages | Reply messages only (free, not counted in the LINE quota) |
| Imported recipes | TheMealDB, matched by have-it-or-not via `ingredient_aliases` (Thai → English). `pantry_staples` never count as missing. Max 3 missing. Credit TheMealDB in the UI |

## LINE commands

```
add @bambam หมูบด 500g
add @nano ไข่ 10 ชิ้น
add @bambam หมูบด 1.5kg ฟรีซ
list @nano
menu @bambam
menu @bambam together
help
```

## Files

| File | Who writes it |
|---|---|
| `supabase/schema.sql` | ✅ done: tables + seed users & equipment |
| `src/lib/line.ts` | ✅ done: signature check + reply |
| `src/app/api/line/route.ts` | ✅ done: webhook → `parseCommand` → DB → reply |
| `src/app/page.tsx`, `src/app/[user]/**` | ✅ done: profile picker, fridge, menu, cook pages |
| `src/lib/commands.ts` → `parseCommand` | ✅ done |
| `src/lib/menu.ts` → `recommendMenus` | ✅ done |
| `src/lib/cook.ts` → `cook` | ✅ done |
| `recipes` table rows | ✅ 16 dorm recipes in `supabase/seed-recipes.sql` + 790 imported in `supabase/seed-themealdb-*.sql` (200 each) |
| `scripts/fetch-themealdb.mjs` | ✅ re-download TheMealDB recipes: `node scripts/fetch-themealdb.mjs` |

## Setup

1. **Supabase**: create a project → SQL Editor → run `supabase/schema.sql`, then `supabase/seed-recipes.sql`, then `supabase/seed-themealdb-1.sql` … `-4.sql` one at a time.
2. **LINE**: LINE Developers → create a Messaging API channel → get the channel secret + access token.
3. **Env**: copy `.env.example` to `.env.local` and fill it in.
4. **Run locally**: `npm run dev` → http://localhost:3000
5. **Deploy**: push to GitHub → import in Vercel → add the same env vars.
6. **Webhook**: in LINE Developers set the Webhook URL to `https://<your-app>.vercel.app/api/line` and turn on "Use webhook".

## Known limits

- Supabase Free pauses a project after ~7 days of low activity (resume from the dashboard).
- Vercel Hobby is for personal, non-commercial use.
- No password: anyone who finds the URL or adds the bot can edit the fridges. Accepted for v1.
