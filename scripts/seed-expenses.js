// Dev helper: seeds varied demo expenses into a group by invite code.
// Usage: node scripts/seed-expenses.js <INVITE_CODE>
const { PrismaClient } = require("@prisma/client");

(async () => {
  const code = process.argv[2];
  const p = new PrismaClient();
  const g = await p.group.findUnique({
    where: { inviteCode: code },
    include: { members: true },
  });
  if (!g || g.members.length < 2) {
    console.error("Group not found or needs 2+ members");
    process.exit(1);
  }

  const [a, b] = g.members.map((m) => m.userId);
  const now = new Date();
  const monthsAgo = (n, day) =>
    new Date(now.getFullYear(), now.getMonth() - n, day);

  const rows = [
    { desc: "Monthly rent", amount: 900, cat: "Rent", by: a, date: monthsAgo(2, 1) },
    { desc: "Electricity bill", amount: 84.5, cat: "Utilities", by: b, date: monthsAgo(2, 9) },
    { desc: "Big grocery run", amount: 132.2, cat: "Groceries", by: a, date: monthsAgo(2, 15) },
    { desc: "Monthly rent", amount: 900, cat: "Rent", by: b, date: monthsAgo(1, 1) },
    { desc: "Wifi bill", amount: 45, cat: "Utilities", by: a, date: monthsAgo(1, 6) },
    { desc: "Pizza night", amount: 38.4, cat: "Food & Dining", by: b, date: monthsAgo(1, 13) },
    { desc: "Cleaning supplies", amount: 27.9, cat: "Household", by: a, date: monthsAgo(1, 20) },
    { desc: "Monthly rent", amount: 900, cat: "Rent", by: a, date: monthsAgo(0, 1) },
    { desc: "Movie tickets", amount: 32, cat: "Entertainment", by: b, date: monthsAgo(0, 2) },
    { desc: "Uber to airport", amount: 24.6, cat: "Transport", by: a, date: monthsAgo(0, 3) },
  ];

  for (const r of rows) {
    const half = Math.round((r.amount / 2) * 100) / 100;
    await p.expense.create({
      data: {
        groupId: g.id,
        paidById: r.by,
        description: r.desc,
        amount: r.amount,
        category: r.cat,
        date: r.date,
        splits: {
          create: [
            { userId: a, amount: half },
            { userId: b, amount: Math.round((r.amount - half) * 100) / 100 },
          ],
        },
      },
    });
  }
  console.log(`Seeded ${rows.length} expenses into ${g.name}`);
  await p.$disconnect();
})();
