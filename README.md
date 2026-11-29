# a-book-for-srishti

A soft, handwritten memory notebook for Srishti. Family and friends each get a **personal magic link**: they can write/edit **only their page** (photo + memory), and read everyone else’s pages in a gentle page-curl book. Srishti’s link is **read-only**. Shankar has admin.

## Stack

- Vite + React
- Tailwind CSS v4
- Supabase (Postgres + Storage) — optional; runs in **demo mode** with localStorage if env vars are missing
- [react-pageflip](https://www.npmjs.com/package/react-pageflip) / StPageFlip for soft page turns

## Experiences

| Who | URL | What they get |
| --- | --- | --- |
| **Srishti** | `/for-you` | Direct gift notebook — no name typing |
| **Family & friends** | `/` | Name gate → guided questions + browse others |
| **Shankar (host)** | `/admin` | Invite list, links, previews |

## Local demo (no Supabase)

```bash
cd ~/Downloads/for-srishti
npm install
npm run dev
```

- Open `/for-you` for Srishti’s gift  
- Open `/` and type `Dishani` / `Srijani` / `Shankar` for contributors  
- `/admin` — password default `srishti`

## Production (Supabase)

1. Create a Supabase project  
2. Run [`supabase/setup.sql`](supabase/setup.sql) in the SQL editor  
3. Copy `.env.example` → `.env.local` and fill:

```
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
VITE_ADMIN_PASSWORD=...
```

4. `npm run build` and deploy (Vercel works well)

## Product rules

| Role | Edit own page | Read book | Admin |
| --- | --- | --- | --- |
| Contributor | Yes (via personal `/p/:token`) | Yes | No |
| Srishti | No | Yes | No |
| Admin (Shankar) | Yes | Yes | Yes |

No account login — the secret is the personal link.
