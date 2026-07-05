// Verifies the settlement API rejects payments above the outstanding debt.
// Usage: node scripts/test-overpay.js <INVITE_CODE>
const { PrismaClient } = require("@prisma/client");

(async () => {
  const p = new PrismaClient();
  const g = await p.group.findUnique({
    where: { inviteCode: process.argv[2] },
    include: { members: { include: { user: true } } },
  });
  const sara = g.members.find((m) => m.user.email === "sara@splitmate.dev").userId;
  const test = g.members.find((m) => m.user.email === "test@splitmate.dev").userId;
  await p.$disconnect();

  const login = await fetch("http://localhost:3000/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "sara@splitmate.dev", password: "test123456" }),
  });
  const cookie = login.headers.get("set-cookie").split(";")[0];

  const attempt = (amount) =>
    fetch(`http://localhost:3000/api/groups/${g.id}/settlements`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ fromId: sara, toId: test, amount }),
    });

  const over = await attempt(5000);
  console.log("Overpay 5000 →", over.status, await over.text());

  const reversed = await fetch(
    `http://localhost:3000/api/groups/${g.id}/settlements`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ fromId: test, toId: sara, amount: 10 }),
    }
  );
  console.log("Wrong direction →", reversed.status, await reversed.text());

  const partial = await attempt(50);
  console.log("Valid partial 50 →", partial.status, await partial.text());
})();
