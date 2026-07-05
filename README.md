# 💸 SplitMate — Split expenses, stay friends

A full-stack expense-splitting app for roommates: track shared expenses, see who owes whom, and settle up with the **fewest possible payments**.

> Built with Next.js 16, TypeScript, Prisma, and PostgreSQL — with real-time sync, an animated debt graph, and Spotify-style monthly recaps.

## ✨ Features

- **Groups with invite codes** — create a group for your flat or trip, share a 6-character code, roommates join instantly.
- **Flexible expense splitting** — split equally among any subset of members, or set custom per-person amounts with live validation that shares add up.
- **Min-cash-flow settlement algorithm** — instead of everyone paying everyone, a greedy algorithm computes the minimum set of transfers that clears all debts (at most *n − 1* payments for *n* members).
- **Partial settlements** — pay any amount toward a debt; the UI previews what will remain, and the server enforces that payments never exceed the outstanding balance.
- **Animated debt graph** — an SVG network visualization of who owes whom. Toggle between *actual* pairwise debts and the *simplified* transfer set and watch payments collapse.
- **Real-time sync** — Server-Sent Events push changes to every group member instantly, with animated toast notifications ("⚡ Sara added 'Groceries' — $42.00").
- **Personal dashboard** — animated counters, a 6-month spending trend chart, and a category breakdown of *your share* (not just group totals).
- **Spending Wrapped** — a full-screen, auto-advancing story recap of each month: total spent, top category, biggest splurge, wallet MVP, and your cost of living. Confetti included.

## 🧠 The interesting engineering bits

- **Balances are always computed, never stored.** Every balance derives from the immutable log of expenses + settlements, so totals can never drift out of sync.
- **Debt simplification** (`src/lib/balances.ts`) — a greedy min-cash-flow algorithm repeatedly matches the largest debtor with the largest creditor. Money amounts are handled with cent-level rounding, and equal splits distribute leftover cents deterministically.
- **Server-enforced business rules** — the client validates for UX, but the API independently re-checks membership, split sums, and settlement caps. Bad data physically can't get in.
- **Real-time without websockets or paid services** — a lightweight in-memory pub/sub bus behind an SSE endpoint (`/api/events`). The subscribe/publish interface is designed to swap to Redis pub/sub for multi-instance deployments.
- **Custom JWT auth** — bcrypt password hashing, `jose`-signed tokens in httpOnly cookies, and a React-`cache()`d session lookup per request. No auth library.

## 🛠 Tech stack

| Layer | Tech |
|---|---|
| Framework | Next.js 16 (App Router, Server Components) |
| Language | TypeScript |
| Database | PostgreSQL (Neon) via Prisma ORM |
| Styling | Tailwind CSS v4, custom dark design system |
| Animation | Framer Motion, canvas-confetti |
| Charts | Recharts |
| Auth | Custom JWT (jose + bcryptjs) |
| Real-time | Server-Sent Events |

## 🚀 Running locally

```bash
git clone <this-repo>
cd splitmate
npm install

# .env
DATABASE_URL="<your postgres connection string>"
AUTH_SECRET="<any long random hex string>"

npx prisma migrate dev
npm run dev
```

Open http://localhost:3000, register an account, create a group, and share the invite code with a second account to see real-time sync in action.

Demo data helpers live in `scripts/` (e.g. `node scripts/seed-expenses.js <INVITE_CODE>`).

## 📐 Data model

```
User ──< GroupMember >── Group
                          Group ──< Expense ──< ExpenseSplit
                          Group ──< Settlement
```

---

Built by **Muhammad Hasnain Ajmal**.
