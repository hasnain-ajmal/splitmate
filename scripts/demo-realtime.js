// Dev helper: acts as Sara through the real HTTP API — logs in and posts
// an expense — so you can watch another browser update in real time.
// Usage: node scripts/demo-realtime.js <INVITE_CODE>
const { PrismaClient } = require("@prisma/client");

const BASE = "http://localhost:3000";

(async () => {
  const code = process.argv[2];
  const p = new PrismaClient();
  const g = await p.group.findUnique({
    where: { inviteCode: code },
    include: { members: true },
  });
  if (!g) {
    console.error("No group with code", code);
    process.exit(1);
  }
  await p.$disconnect();

  const login = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "sara@splitmate.dev", password: "test123456" }),
  });
  if (!login.ok) throw new Error("Login failed: " + (await login.text()));
  const cookie = login.headers.get("set-cookie").split(";")[0];

  const [a, b] = g.members.map((m) => m.userId);
  const res = await fetch(`${BASE}/api/groups/${g.id}/expenses`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify({
      description: "Late night biryani",
      amount: 22,
      category: "Food & Dining",
      paidById: g.members.find((m) => m.userId !== a)?.userId ?? b,
      splits: [
        { userId: a, amount: 11 },
        { userId: b, amount: 11 },
      ],
    }),
  });
  console.log("Expense POST:", res.status, await res.text());
})();
