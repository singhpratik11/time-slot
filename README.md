# Time slot

A small Next.js app for scheduling meetings. Each **counter** is one meeting: people open its link, pick the hours that work, and the best slot rises to the top.

## Profiles

Use the switcher at the top right:

- **Guest** (default): see counters and vote.
- **Admin**: password-protected. Create counters, rename them, change their dates (first day + 1–7 days), copy their link, reset votes, delete them. Go to **Manage counters** (`/admin`).

The admin password is `Pratik` unless you set `ADMIN_PASSWORD` (do that on Vercel: the repo is public-facing, so treat the default as a placeholder).

## Voting flow on a counter

1. **Consensus**: the best slot so far, and a vote count for every hour.
2. **Name**: who you are.
3. **Day**: one of the counter's days.
4. **Time of day**: morning, afternoon, evening or night.
5. **Hours**: tap the one-hour slots that work, then save.

## Run locally (Mac)

Needs Node.js 20.9 or newer (`node -v` to check; install from nodejs.org or `brew install node`).

```bash
npm install
npm run dev
```

Open http://localhost:3000. To try it as several people, open it in a second browser or a private window and use another name.

Locally, counters and votes are saved to `.data/db.json`. Delete that file to start over.

## Deploy to Vercel

1. Push this folder to a GitHub repo.
2. In Vercel: **Add New → Project**, import the repo. No build settings to change.
3. Votes need a database on Vercel, since its servers can't keep files. In the project, open **Storage → Create Database → Upstash (Redis)** and connect it to the project. Vercel adds `KV_REST_API_URL` and `KV_REST_API_TOKEN` for you.
4. Under **Settings → Environment Variables**, add `ADMIN_PASSWORD` (your own password) and optionally `ADMIN_SECRET` (any long random string).
5. Redeploy so the new variables take effect.

Already have an Upstash Redis database from another project? You can connect that one instead: every key this app writes starts with `timeslot:`, so it won't touch the other project's data. They share the database's free-tier limits (requests and storage).

To use your Upstash database locally too, copy `.env.example` to `.env.local` and fill in the two values.

## Where to change things

- `lib/slots.js`: time-of-day ranges, max days per counter.
- `app/page.js`: list of counters. `app/c/[id]/page.js`: a counter's voting screens. `app/admin/page.js`: admin panel.
- `app/components/Header.js`: top bar and profile switcher.
- `app/api/polls/...`: counters API (list/create, edit/reset/delete, votes). `app/api/auth/...`: admin sign-in.
- `lib/store.js`: storage (Redis when configured, otherwise a local JSON file). `lib/auth.js`: admin password and cookie.

People are matched by the name they type; there's no login yet.
