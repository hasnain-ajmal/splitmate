"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import Avatar from "@/components/Avatar";
import AddExpenseModal from "./AddExpenseModal";
import BalancesPanel from "./BalancesPanel";
import DebtGraph from "./DebtGraph";
import {
  computeNetBalances,
  computePairwiseDebts,
  simplifyDebts,
} from "@/lib/balances";
import { categoryEmoji, formatDate, formatMoney } from "@/lib/utils";

export type Member = { id: string; name: string; color: string; role: string };

export type ExpenseItem = {
  id: string;
  description: string;
  amount: number;
  category: string;
  date: string;
  paidById: string;
  paidByName: string;
  splits: { userId: string; amount: number }[];
};

export type SettlementItem = {
  id: string;
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  amount: number;
  note: string | null;
  createdAt: string;
};

type FeedItem =
  | { kind: "expense"; date: string; expense: ExpenseItem }
  | { kind: "settlement"; date: string; settlement: SettlementItem };

export default function GroupView({
  group,
  members,
  expenses,
  settlements,
  currentUserId,
  isAdmin,
}: {
  group: { id: string; name: string; emoji: string; currency: string; inviteCode: string };
  members: Member[];
  expenses: ExpenseItem[];
  settlements: SettlementItem[];
  currentUserId: string;
  isAdmin: boolean;
}) {
  const router = useRouter();
  const [showAdd, setShowAdd] = useState(false);
  const [copied, setCopied] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [tab, setTab] = useState<"activity" | "graph">("activity");

  const net = useMemo(
    () =>
      computeNetBalances(
        members.map((m) => m.id),
        expenses,
        settlements
      ),
    [members, expenses, settlements]
  );
  const transfers = useMemo(() => simplifyDebts(net), [net]);
  const pairwise = useMemo(
    () => computePairwiseDebts(expenses, settlements),
    [expenses, settlements]
  );

  const feed: FeedItem[] = useMemo(() => {
    const items: FeedItem[] = [
      ...expenses.map((e) => ({ kind: "expense" as const, date: e.date, expense: e })),
      ...settlements.map((s) => ({
        kind: "settlement" as const,
        date: s.createdAt,
        settlement: s,
      })),
    ];
    return items.sort((a, b) => b.date.localeCompare(a.date));
  }, [expenses, settlements]);

  async function copyCode() {
    await navigator.clipboard.writeText(group.inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  async function deleteExpense(id: string) {
    setDeleting(id);
    const res = await fetch(`/api/expenses/${id}`, { method: "DELETE" });
    if (res.ok) router.refresh();
    setDeleting(null);
  }

  function yourShare(e: ExpenseItem) {
    const share = e.splits.find((s) => s.userId === currentUserId)?.amount ?? 0;
    if (e.paidById === currentUserId) return e.amount - share; // you lent
    return -share; // you borrowed
  }

  return (
    <div>
      <Link href="/app" className="text-muted text-sm hover:text-foreground transition-colors">
        ← All groups
      </Link>

      <div className="flex items-center justify-between flex-wrap gap-4 mt-3">
        <div className="flex items-center gap-3">
          <span className="text-4xl">{group.emoji}</span>
          <div>
            <h1 className="text-2xl font-bold">{group.name}</h1>
            <div className="flex items-center gap-2 mt-1">
              <div className="flex -space-x-1.5">
                {members.map((m) => (
                  <Avatar key={m.id} name={m.name} color={m.color} size={22} />
                ))}
              </div>
              <button
                onClick={copyCode}
                className="text-xs font-mono bg-surface-2 border border-borderc rounded-md px-2 py-0.5 text-muted hover:text-foreground transition-colors"
                title="Copy invite code"
              >
                {copied ? "Copied! ✓" : `Invite: ${group.inviteCode}`}
              </button>
            </div>
          </div>
        </div>
        <div className="flex gap-3">
          <Link href={`/app/groups/${group.id}/wrapped`} className="btn-ghost">
            ✨ Wrapped
          </Link>
          <button className="btn-primary" onClick={() => setShowAdd(true)}>
            + Add expense
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6 mt-8 items-start">
        <div className="lg:col-span-2">
          <div className="flex items-center gap-4 mb-3">
            {(
              [
                { key: "activity", label: "Activity" },
                { key: "graph", label: "Debt graph" },
              ] as const
            ).map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`text-sm font-semibold uppercase tracking-wider transition-colors ${
                  tab === t.key
                    ? "text-foreground border-b-2 border-accent pb-1"
                    : "text-muted hover:text-foreground pb-1 border-b-2 border-transparent"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === "graph" ? (
            <DebtGraph
              members={members}
              raw={pairwise}
              simplified={transfers}
              currency={group.currency}
              currentUserId={currentUserId}
            />
          ) : feed.length === 0 ? (
            <div className="card p-10 text-center">
              <div className="text-4xl">🧾</div>
              <p className="text-muted text-sm mt-3">
                No expenses yet. Add the first one!
              </p>
            </div>
          ) : (
            <ul className="space-y-2">
              <AnimatePresence initial={false}>
                {feed.map((item) =>
                  item.kind === "expense" ? (
                    <motion.li
                      key={`e-${item.expense.id}`}
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -24 }}
                      className="card p-4 flex items-center gap-3 group/item"
                    >
                      <span className="text-2xl w-10 text-center shrink-0">
                        {categoryEmoji(item.expense.category)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium truncate">{item.expense.description}</p>
                        <p className="text-muted text-xs mt-0.5">
                          {item.expense.paidById === currentUserId
                            ? "You"
                            : item.expense.paidByName}{" "}
                          paid · {formatDate(item.expense.date)}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-semibold">
                          {formatMoney(item.expense.amount, group.currency)}
                        </p>
                        {(() => {
                          const share = yourShare(item.expense);
                          if (Math.abs(share) < 0.005)
                            return <p className="text-muted text-xs mt-0.5">not involved</p>;
                          return (
                            <p
                              className={`text-xs mt-0.5 ${share > 0 ? "text-success" : "text-danger"}`}
                            >
                              you {share > 0 ? "lent" : "borrowed"}{" "}
                              {formatMoney(Math.abs(share), group.currency)}
                            </p>
                          );
                        })()}
                      </div>
                      {(item.expense.paidById === currentUserId || isAdmin) && (
                        <button
                          onClick={() => deleteExpense(item.expense.id)}
                          disabled={deleting === item.expense.id}
                          className="text-muted hover:text-danger transition-colors opacity-0 group-hover/item:opacity-100 shrink-0"
                          title="Delete expense"
                        >
                          {deleting === item.expense.id ? "…" : "✕"}
                        </button>
                      )}
                    </motion.li>
                  ) : (
                    <motion.li
                      key={`s-${item.settlement.id}`}
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -24 }}
                      className="card p-4 flex items-center gap-3 border-success/20"
                    >
                      <span className="text-2xl w-10 text-center shrink-0">💸</span>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium">
                          {item.settlement.fromId === currentUserId
                            ? "You"
                            : item.settlement.fromName}{" "}
                          paid{" "}
                          {item.settlement.toId === currentUserId
                            ? "you"
                            : item.settlement.toName}
                        </p>
                        <p className="text-muted text-xs mt-0.5">
                          {item.settlement.note ? `${item.settlement.note} · ` : ""}
                          {formatDate(item.settlement.createdAt)}
                        </p>
                      </div>
                      <p className="font-semibold text-success shrink-0">
                        {formatMoney(item.settlement.amount, group.currency)}
                      </p>
                    </motion.li>
                  )
                )}
              </AnimatePresence>
            </ul>
          )}
        </div>

        <BalancesPanel
          groupId={group.id}
          currency={group.currency}
          members={members}
          net={net}
          transfers={transfers}
          currentUserId={currentUserId}
        />
      </div>

      <AddExpenseModal
        open={showAdd}
        onClose={() => setShowAdd(false)}
        groupId={group.id}
        currency={group.currency}
        members={members}
        currentUserId={currentUserId}
      />
    </div>
  );
}
