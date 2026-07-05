// One-off: remove the incorrectly seeded cross-expenses so they can be re-seeded.
const { PrismaClient } = require("@prisma/client");

(async () => {
  const p = new PrismaClient();
  const r = await p.expense.deleteMany({
    where: {
      description: {
        in: ["Concert tickets", "Petrol for road trip", "Snacks & drinks"],
      },
    },
  });
  console.log("Deleted", r.count, "bad expenses");
  await p.$disconnect();
})();
