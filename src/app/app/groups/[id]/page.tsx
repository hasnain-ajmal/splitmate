import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import GroupView from "@/components/group/GroupView";

export default async function GroupPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;

  const group = await prisma.group.findUnique({
    where: { id },
    include: {
      members: {
        orderBy: { joinedAt: "asc" },
        include: {
          user: { select: { id: true, name: true, avatarColor: true } },
        },
      },
      expenses: {
        orderBy: { date: "desc" },
        include: {
          paidBy: { select: { id: true, name: true } },
          splits: { select: { userId: true, amount: true } },
        },
      },
      settlements: {
        orderBy: { createdAt: "desc" },
        include: {
          from: { select: { id: true, name: true } },
          to: { select: { id: true, name: true } },
        },
      },
    },
  });

  const membership = group?.members.find((m) => m.userId === user.id);
  if (!group || !membership) notFound();

  return (
    <GroupView
      group={{
        id: group.id,
        name: group.name,
        emoji: group.emoji,
        currency: group.currency,
        inviteCode: group.inviteCode,
      }}
      members={group.members.map((m) => ({
        id: m.user.id,
        name: m.user.name,
        color: m.user.avatarColor,
        role: m.role,
      }))}
      expenses={group.expenses.map((e) => ({
        id: e.id,
        description: e.description,
        amount: e.amount,
        category: e.category,
        date: e.date.toISOString(),
        paidById: e.paidBy.id,
        paidByName: e.paidBy.name,
        splits: e.splits,
      }))}
      settlements={group.settlements.map((s) => ({
        id: s.id,
        fromId: s.from.id,
        fromName: s.from.name,
        toId: s.to.id,
        toName: s.to.name,
        amount: s.amount,
        note: s.note,
        createdAt: s.createdAt.toISOString(),
      }))}
      currentUserId={user.id}
      isAdmin={membership.role === "admin"}
    />
  );
}
