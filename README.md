# Meeting time picker

A small Next.js app for finding one meeting time in the next two days.

1. **Consensus**: the best slot so far, and a vote count for every hour.
2. **Name**: who you are.
3. **Day**: tomorrow or the day after.
4. **Time of day**: morning, afternoon, evening or night.
5. **Hours**: tap the one-hour slots that work, then save.

## Run locally (Mac)

Needs Node.js 20.9 or newer (`node -v` to check; install from nodejs.org or `brew install node`).

```bash
npm install
npm run dev
```

Open http://localhost:3000. To try it as several people, open it in a second browser or a private window and use another name.

Locally, votes are saved to `.data/votes.json`. Delete that file to start over.

## Deploy to Vercel

1. Push this folder to a GitHub repo.
2. In Vercel: **Add New → Project**, import the repo. No build settings to change.
3. Votes need a database on Vercel, since its servers can't keep files. In the project, open **Storage → Create Database → Upstash (Redis)** and connect it to the project. Vercel adds `KV_REST_API_URL` and `KV_REST_API_TOKEN` for you.
4. Redeploy so the new variables take effect.

To use your Upstash database locally too, copy `.env.example` to `.env.local` and fill in the two values.

## Where to change things

- `lib/slots.js`: number of days, time-of-day ranges.
- `app/page.js`: the screens.
- `app/api/votes/route.js`: the API (`GET` lists votes, `POST {name, slots}` saves one person's picks).
- `lib/store.js`: storage (Redis when configured, otherwise a local JSON file).

People are matched by the name they type; there's no login yet.
