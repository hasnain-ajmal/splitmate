import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import GroupsHome, { type GroupCard } from "@/components/GroupsHome";

export default async function AppHome() {
  const user = await requireUser();

  const memberships = await prisma.groupMember.findMany({
    where: { userId: user.id },
    orderBy: { joinedAt: "desc" },
    include: {
      group: {
        include: {
          members: {
            include: {
              user: { select: { name: true, avatarColor: true } },
            },
          },
          expenses: { select: { amount: true } },
        },
      },
    },
  });

  const groups: GroupCard[] = memberships.map(({ group }) => ({
    id: group.id,
    name: group.name,
    emoji: group.emoji,
    currency: group.currency,
    memberCount: group.members.length,
    members: group.members.map((m) => ({
      name: m.user.name,
      color: m.user.avatarColor,
    })),
    totalSpent: group.expenses.reduce((sum, e) => sum + e.amount, 0),
  }));

  return <GroupsHome firstName={user.name.split(" ")[0]} groups={groups} />;
}
