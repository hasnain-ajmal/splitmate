// Dev helper: adds a demo roommate ("Sara Khan") to a group by invite code.
// Usage: node scripts/seed-demo.js <INVITE_CODE>
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

(async () => {
  const code = process.argv[2];
  if (!code) {
    console.error("Usage: node scripts/seed-demo.js <INVITE_CODE>");
    process.exit(1);
  }

  const p = new PrismaClient();
  const g = await p.group.findUnique({ where: { inviteCode: code } });
  if (!g) {
    console.error("No group with invite code", code);
    process.exit(1);
  }

  const hash = await bcrypt.hash("test123456", 10);
  const u = await p.user.upsert({
    where: { email: "sara@splitmate.dev" },
    update: {},
    create: {
      name: "Sara Khan",
      email: "sara@splitmate.dev",
      passwordHash: hash,
      avatarColor: "#ec4899",
    },
  });
  await p.groupMember.upsert({
    where: { userId_groupId: { userId: u.id, groupId: g.id } },
    update: {},
    create: { userId: u.id, groupId: g.id },
  });
  console.log("Sara Khan joined group:", g.name);
  await p.$disconnect();
})();
