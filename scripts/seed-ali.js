// Dev helper: adds a third roommate (Ali) plus cross-expenses that create
// a debt cycle — makes the debt-graph simplification worth watching.
// Usage: node scripts/seed-ali.js <INVITE_CODE>
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

(async () => {
  const p = new PrismaClient();
  const g = await p.group.findUnique({
    where: { inviteCode: process.argv[2] },
    include: { members: { include: { user: true } } },
  });
  if (!g) throw new Error("Group not found");

  const hash = await bcrypt.hash("test123456", 10);
  const ali = await p.user.upsert({
    where: { email: "ali@splitmate.dev" },
    update: {},
    create: {
      name: "Ali Raza",
      email: "ali@splitmate.dev",
      passwordHash: hash,
      avatarColor: "#f97316",
    },
  });
  await p.groupMember.upsert({
    where: { userId_groupId: { userId: ali.id, groupId: g.id } },
    update: {},
    create: { userId: ali.id, groupId: g.id },
  });

  const test = g.members.find((m) => m.user.email === "test@splitmate.dev").userId;
  const sara = g.members.find((m) => m.user.email === "sara@splitmate.dev").userId;

  const expenses = [
    { desc: "Concert tickets", amount: 90, cat: "Entertainment", by: ali.id },
    { desc: "Petrol for road trip", amount: 45, cat: "Transport", by: test },
    { desc: "Snacks & drinks", amount: 30, cat: "Groceries", by: sara },
  ];

  for (const e of expenses) {
    const third = Math.round((e.amount / 3) * 100) / 100;
    const first = Math.round((e.amount - 2 * third) * 100) / 100;
    await p.expense.create({
      data: {
        groupId: g.id,
        paidById: e.by,
        description: e.desc,
        amount: e.amount,
        category: e.cat,
        date: new Date(),
        splits: {
          create: [
            { userId: test, amount: first },
            { userId: sara, amount: third },
            { userId: ali.id, amount: third },
          ],
        },
      },
    });
  }
  console.log("Ali joined + 3 cross-expenses seeded");
  await p.$disconnect();
})();
