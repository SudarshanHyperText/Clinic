# VaidyaDesk

Clinic operations software for Indian OPD practices: day board, queue, people files, charts, ledger, outreach, stores, and a patient share link.

This is an **original product**. It covers the same *jobs* as typical practice suites (calendar, EMR, billing, SMS). It does **not** use Practo, Ray, or any other vendor’s name, logo, colours, layout, or copy.

## Stack

Next.js (React) · Prisma · SQLite for local (Postgres on Hostinger) · Tailwind · PWA · Razorpay-ready env (test collect works without keys)

## Run locally

```bash
npm install
npx prisma migrate dev --name init
npx prisma db seed
npm run dev
```

Open http://localhost:3000

- Owner: `owner@vaidyadesk.local` / `clinic123`
- Reception: `desk@vaidyadesk.local` / `clinic123`
- Or **Continue with Google** on `/login` (creates a new empty clinic). Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `APP_URL` in `.env`. OAuth redirect: `{APP_URL}/api/auth/google/callback`.
- Google **app verification is not needed**: consent screen **Testing** (do not Publish), no logo, scopes only `openid` + email. Add your Gmail as a test user. Publishing to Production is what triggers Google’s verification review.

## Hostinger KVM 2

1. Ubuntu 24.04, Node 20+, Nginx, SSL.
2. Set `DATABASE_URL` to Postgres on the same VPS (or keep SQLite for a single small clinic).
3. Set `AUTH_SECRET` to a long random string.
4. `npm run build && npm start` behind Nginx on port 3000.
5. Optional: `docker compose up -d` for Postgres + Redis. Redis is for a future real SMS worker; the demo outbox does not need it.

Hotel app can share the VPS with a second Node process and another server block. Use a **separate database**.

## What is demo vs live

| Module | In this build |
|---|---|
| Board, queue, walk-in | Live on SQLite |
| People, groups, search | Live |
| Chart, Rx, procedures, plans | Live |
| Invoices, receipts, cash/UPI | Live (gateway is a labelled test collect) |
| Outreach | Logs messages, decrements SMS counter |
| Share + feedback | Public token page |
| Seat plans | Records plan on the clinic; wire Razorpay when you have keys |

## Copyright

Do not paste screenshots, CSS, or help-centre text from other clinic products into this repo.
