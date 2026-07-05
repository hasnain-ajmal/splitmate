import { round2 } from "./utils";

export type ExpenseForBalance = {
  paidById: string;
  amount: number;
  splits: { userId: string; amount: number }[];
};

export type SettlementForBalance = {
  fromId: string;
  toId: string;
  amount: number;
};

export type Transfer = { fromId: string; toId: string; amount: number };

/**
 * Net balance per member.
 * Positive = the group owes this person money (they're owed).
 * Negative = this person owes the group.
 *
 * Paying an expense credits you; your share of any expense debits you.
 * Recording a settlement (you paid someone back) credits you and debits
 * the receiver — so recorded repayments move both parties toward zero.
 */
export function computeNetBalances(
  memberIds: string[],
  expenses: ExpenseForBalance[],
  settlements: SettlementForBalance[]
): Record<string, number> {
  const net: Record<string, number> = {};
  for (const id of memberIds) net[id] = 0;

  for (const e of expenses) {
    net[e.paidById] = (net[e.paidById] ?? 0) + e.amount;
    for (const s of e.splits) {
      net[s.userId] = (net[s.userId] ?? 0) - s.amount;
    }
  }

  for (const s of settlements) {
    net[s.fromId] = (net[s.fromId] ?? 0) + s.amount;
    net[s.toId] = (net[s.toId] ?? 0) - s.amount;
  }

  for (const id of Object.keys(net)) net[id] = round2(net[id]);
  return net;
}

const EPSILON = 0.005;

/**
 * Min-cash-flow debt simplification (greedy).
 *
 * Instead of everyone paying everyone, repeatedly match the largest
 * debtor with the largest creditor and settle as much as possible in
 * one transfer. Produces at most (n - 1) transfers for n members with
 * non-zero balances — the theoretical minimum for a connected debt graph.
 */
export function simplifyDebts(net: Record<string, number>): Transfer[] {
  const debtors: { id: string; amt: number }[] = [];
  const creditors: { id: string; amt: number }[] = [];

  for (const [id, value] of Object.entries(net)) {
    if (value < -EPSILON) debtors.push({ id, amt: -value });
    else if (value > EPSILON) creditors.push({ id, amt: value });
  }

  debtors.sort((a, b) => b.amt - a.amt);
  creditors.sort((a, b) => b.amt - a.amt);

  const transfers: Transfer[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].amt, creditors[j].amt);
    transfers.push({
      fromId: debtors[i].id,
      toId: creditors[j].id,
      amount: round2(pay),
    });
    debtors[i].amt -= pay;
    creditors[j].amt -= pay;
    if (debtors[i].amt <= EPSILON) i++;
    if (creditors[j].amt <= EPSILON) j++;
  }

  return transfers;
}

/**
 * Raw pairwise debts: who literally owes whom, expense by expense,
 * before any simplification. Each split participant owes the payer
 * their share; repayments cancel debt in the opposite direction.
 * Opposite directions between the same two people are netted.
 */
export function computePairwiseDebts(
  expenses: ExpenseForBalance[],
  settlements: SettlementForBalance[]
): Transfer[] {
  const owed = new Map<string, number>(); // "debtor|creditor" -> amount

  const add = (debtor: string, creditor: string, amount: number) => {
    if (debtor === creditor || amount <= 0) return;
    const key = `${debtor}|${creditor}`;
    owed.set(key, (owed.get(key) ?? 0) + amount);
  };

  for (const e of expenses) {
    for (const s of e.splits) {
      if (s.userId !== e.paidById) add(s.userId, e.paidById, s.amount);
    }
  }
  // "from paid to" cancels from's debt toward to (modelled as reverse debt,
  // netted out below).
  for (const s of settlements) add(s.toId, s.fromId, s.amount);

  const seen = new Set<string>();
  const transfers: Transfer[] = [];
  for (const [key, value] of owed) {
    if (seen.has(key)) continue;
    const [debtor, creditor] = key.split("|");
    const reverseKey = `${creditor}|${debtor}`;
    seen.add(key);
    seen.add(reverseKey);

    const net = round2(value - (owed.get(reverseKey) ?? 0));
    if (net > EPSILON) {
      transfers.push({ fromId: debtor, toId: creditor, amount: net });
    } else if (net < -EPSILON) {
      transfers.push({ fromId: creditor, toId: debtor, amount: -net });
    }
  }
  return transfers;
}

/** Split an amount equally, distributing leftover cents to the first shares. */
export function splitEqually(amount: number, userIds: string[]) {
  const cents = Math.round(amount * 100);
  const base = Math.floor(cents / userIds.length);
  let remainder = cents - base * userIds.length;

  return userIds.map((userId) => {
    const extra = remainder > 0 ? 1 : 0;
    remainder -= extra;
    return { userId, amount: (base + extra) / 100 };
  });
}
