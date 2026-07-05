import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { computeNetBalances } from "@/lib/balances";
import { round2 } from "@/lib/utils";
import DashboardView, {
  type CategorySlice,
  type MonthPoint,
  type RecentItem,
} from "@/components/dashboard/DashboardView";

export const metadata = { title: "Dashboard — SplitMate" };

export default async function DashboardPage() {
  const user = await requireUser();

  const memberships = await prisma.groupMember.findMany({
    where: { userId: user.id },
    include: {
      group: {
        include: {
          members: { select: { userId: true } },
          expenses: {
            include: {
              paidBy: { select: { id: true, name: true } },
              splits: { select: { userId: true, amount: true } },
            },
          },
          settlements: {
            include: {
              from: { select: { id: true, name: true } },
              to: { select: { id: true, name: true } },
            },
          },
        },
      },
    },
  });

  const groups = memberships.map((m) => m.group);

  // Dashboard money aggregates use the user's dominant currency; groups in
  // other currencies still show up in the activity feed.
  const currencyCounts = new Map<string, number>();
  for (const g of groups) {
    currencyCounts.set(g.currency, (currencyCounts.get(g.currency) ?? 0) + 1);
  }
  const primaryCurrency =
    [...currencyCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "$";
  const primaryGroups = groups.filter((g) => g.currency === primaryCurrency);

  // Owed / owe across primary-currency groups.
  let owed = 0;
  let owe = 0;
  for (const g of primaryGroups) {
    const net = computeNetBalances(
      g.members.map((m) => m.userId),
      g.expenses,
      g.settlements
    )[user.id] ?? 0;
    if (net > 0) owed += net;
    else owe += -net;
  }

  // Last 6 months of *your share* of expenses.
  const now = new Date();
  const months: MonthPoint[] = [];
  const monthIndex = new Map<string, number>();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    monthIndex.set(key, months.length);
    months.push({
      label: d.toLocaleDateString("en-US", { month: "short" }),
      total: 0,
    });
  }

  const categoryTotals = new Map<string, number>();

  for (const g of primaryGroups) {
    for (const e of g.expenses) {
      const share = e.splits.find((s) => s.userId === user.id)?.amount ?? 0;
      if (share <= 0) continue;
      const d = new Date(e.date);
      const idx = monthIndex.get(`${d.getFullYear()}-${d.getMonth()}`);
      if (idx !== undefined) {
        months[idx].total = round2(months[idx].total + share);
        categoryTotals.set(
          e.category,
          round2((categoryTotals.get(e.category) ?? 0) + share)
        );
      }
    }
  }

  const categories: CategorySlice[] = [...categoryTotals.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  const monthSpend = months[months.length - 1].total;

  // Recent activity across all groups (expenses + settlements, newest first).
  const recent: RecentItem[] = [
    ...groups.flatMap((g) =>
      g.expenses.map((e) => ({
        id: `e-${e.id}`,
        groupId: g.id,
        groupEmoji: g.emoji,
        groupName: g.name,
        currency: g.currency,
        title: e.description,
        sub: `${e.paidBy.id === user.id ? "You" : e.paidBy.name} paid`,
        amount: e.amount,
        kind: "expense" as const,
        category: e.category,
        date: e.date.toISOString(),
      }))
    ),
    ...groups.flatMap((g) =>
      g.settlements.map((s) => ({
        id: `s-${s.id}`,
        groupId: g.id,
        groupEmoji: g.emoji,
        groupName: g.name,
        currency: g.currency,
        title: `${s.from.id === user.id ? "You" : s.from.name} paid ${
          s.to.id === user.id ? "you" : s.to.name
        }`,
        sub: "Settlement",
        amount: s.amount,
        kind: "settlement" as const,
        category: null,
        date: s.createdAt.toISOString(),
      }))
    ),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 8);

  const expenseCount = groups.reduce((sum, g) => sum + g.expenses.length, 0);

  return (
    <DashboardView
      firstName={user.name.split(" ")[0]}
      currency={primaryCurrency}
      owed={round2(owed)}
      owe={round2(owe)}
      monthSpend={monthSpend}
      groupCount={groups.length}
      expenseCount={expenseCount}
      monthly={months}
      categories={categories}
      recent={recent}
    />
  );
}
