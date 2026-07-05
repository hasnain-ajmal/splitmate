import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { round2 } from "@/lib/utils";
import WrappedStories, {
  type WrappedStats,
} from "@/components/group/WrappedStories";

export const metadata = { title: "Wrapped — SplitMate" };

export default async function WrappedPage({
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
        include: { user: { select: { id: true, name: true, avatarColor: true } } },
      },
      expenses: {
        include: {
          paidBy: { select: { id: true, name: true, avatarColor: true } },
          splits: { select: { userId: true, amount: true } },
        },
      },
      settlements: true,
    },
  });

  if (!group || !group.members.some((m) => m.userId === user.id)) notFound();

  if (group.expenses.length === 0) {
    return (
      <div className="card p-12 text-center max-w-md mx-auto mt-12">
        <div className="text-5xl">🎬</div>
        <h1 className="text-xl font-bold mt-4">Nothing to wrap yet</h1>
        <p className="text-muted text-sm mt-2">
          Add some expenses first — then come back for the show.
        </p>
        <Link href={`/app/groups/${group.id}`} className="btn-primary inline-block mt-6">
          Back to {group.name}
        </Link>
      </div>
    );
  }

  // Wrap the latest month that has expenses.
  const latest = group.expenses.reduce(
    (max, e) => (e.date > max ? e.date : max),
    group.expenses[0].date
  );
  const y = latest.getFullYear();
  const m = latest.getMonth();
  const inMonth = (d: Date) => d.getFullYear() === y && d.getMonth() === m;

  const monthExpenses = group.expenses.filter((e) => inMonth(e.date));
  const monthSettlements = group.settlements.filter((s) => inMonth(s.createdAt));

  const totalSpent = round2(monthExpenses.reduce((s, e) => s + e.amount, 0));

  const byCategory = new Map<string, number>();
  const byPayer = new Map<string, number>();
  let biggest = monthExpenses[0];
  for (const e of monthExpenses) {
    byCategory.set(e.category, round2((byCategory.get(e.category) ?? 0) + e.amount));
    byPayer.set(e.paidBy.id, round2((byPayer.get(e.paidBy.id) ?? 0) + e.amount));
    if (e.amount > biggest.amount) biggest = e;
  }

  const topCategoryEntry = [...byCategory.entries()].sort((a, b) => b[1] - a[1])[0];
  const topPayerEntry = [...byPayer.entries()].sort((a, b) => b[1] - a[1])[0];
  const topPayerUser = group.members.find((mm) => mm.userId === topPayerEntry[0])?.user;

  const yourShare = round2(
    monthExpenses.reduce(
      (sum, e) => sum + (e.splits.find((s) => s.userId === user.id)?.amount ?? 0),
      0
    )
  );

  const stats: WrappedStats = {
    groupId: group.id,
    groupName: group.name,
    emoji: group.emoji,
    currency: group.currency,
    monthLabel: new Date(y, m, 1).toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    }),
    totalSpent,
    expenseCount: monthExpenses.length,
    topCategory: topCategoryEntry
      ? { name: topCategoryEntry[0], amount: topCategoryEntry[1] }
      : null,
    biggestExpense: biggest
      ? {
          description: biggest.description,
          amount: biggest.amount,
          paidByName: biggest.paidBy.name.split(" ")[0],
        }
      : null,
    topPayer: topPayerUser
      ? {
          name: topPayerUser.name.split(" ")[0],
          color: topPayerUser.avatarColor,
          amount: topPayerEntry[1],
          isYou: topPayerUser.id === user.id,
        }
      : null,
    settlementCount: monthSettlements.length,
    settledAmount: round2(monthSettlements.reduce((s, x) => s + x.amount, 0)),
    yourShare,
  };

  return <WrappedStories stats={stats} />;
}
