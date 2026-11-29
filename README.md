# a-book-for-srishti

A soft, handwritten memory notebook for Srishti. Family and friends each write their own page. Srishti opens the finished book. Shankar keeps the invite list.

## Stack

- Vite + React
- Tailwind CSS v4
- Supabase (Postgres + Storage). Without env vars the app runs in demo mode and keeps the book in localStorage.

## Experiences

| Who | URL | What they get |
| --- | --- | --- |
| **Srishti** | `/` | The gift notebook. |
| **Family & friends** | `/write` | Name gate, then their page. A personal link is `/p/:token`. |
| **Shankar (host)** | `/admin` | Invite list and links |

## Local demo (no Supabase)

```bash
npm install
npm run dev
```

- Open `/` for Srishti’s gift
- Open `/write` and type a name from the demo roster
- `/admin` uses the password in `.env.local`, or `srishti` when that value is unset

## Production (Supabase)

1. Create a Supabase project
2. Run [`supabase/setup.sql`](supabase/setup.sql) in the SQL editor
3. If letters were saved before each answer had its own column, run [`supabase/split_entry_answers.sql`](supabase/split_entry_answers.sql)
4. Run [`supabase/entry_photos.sql`](supabase/entry_photos.sql) so a writer can save as many photos of her as they want. Those stay off `photo_path` (their face) and `with_photo_path` (the first photo with her).
5. Copy `.env.example` to `.env.local` and fill in the project values
6. `npm run build` and deploy. `vercel.json` sends every path to the app.

## Product rules

| Role | Edit own page | Read book | Admin |
| --- | --- | --- | --- |
| Contributor | Yes (via personal `/p/:token`) | Yes | No |
| Srishti | No | Yes | No |
| Admin (Shankar) | Yes | Yes | Yes |

No account login. The personal link is the secret.
