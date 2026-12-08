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
| Removing items | Soft delete: "หมดแล้ว / ลบ" sets `qty = 0`. A real DELETE would break `cook_log_items`. Every list hides `qty = 0` |
| Item actions | Server actions filter by `id` **and** `owner`, so one fridge can't edit the other's rows |
| Freshness badge | Fridge: <3 days fresh, 3–5 use soon, 6+ old. Freezer: <30 / 30–59 / 60+. Rough rule of thumb, not a food-safety standard |
| Barcode | Camera scan (native `BarcodeDetector`, or a WASM polyfill on iPhone) → Open Food Facts → fills the add form. User still checks and presses add. Thai coverage is spotty |
| Thai names | `supabase/thai-names.sql` adds `recipes.name_th` (790 meals) and `ingredient_translations` (946 ingredients), and copies those pairs into `ingredient_aliases`. Translations live in `data/th/*.json`; rebuild with `node scripts/build-thai-sql.mjs`. The app works before the file is run (it falls back to English) |
| Install / theme | PWA: `app/manifest.ts` + generated icons (`app/icon.tsx`, `app/apple-icon.tsx`). Dark mode follows the system setting; colors are tokens in `globals.css` (`bg-card`, `text-muted`...) |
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
| `src/app/[user]/history` | ✅ cook history (last 50) |
| `src/app/[user]/settings` | ✅ equipment toggles + Thai → English aliases, shows fridge items with no alias |
| `src/lib/*.test.ts` | ✅ Vitest: `npm test` |
| `vercel.json` | ✅ functions run in Tokyo (`hnd1`), next to the database |
| `data/th/*.json`, `scripts/build-thai-sql.mjs` | ✅ Thai translations → `supabase/thai-names.sql` (machine-written by Claude: check odd ones) |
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
- Barcode lookup uses Open Food Facts; many Thai products are missing or have no Thai name.
- No password: anyone who finds the URL or adds the bot can edit the fridges. Accepted for v1.
