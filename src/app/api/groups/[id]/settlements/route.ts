import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { round2, formatMoney } from "@/lib/utils";
import { publish } from "@/lib/events";
import { computeNetBalances } from "@/lib/balances";

const settlementSchema = z.object({
  fromId: z.string().min(1),
  toId: z.string().min(1),
  amount: z.number().positive("Amount must be greater than zero").max(10_000_000),
  note: z.string().trim().max(100).optional(),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: groupId } = await params;
  const membership = await prisma.groupMember.findUnique({
    where: { userId_groupId: { userId: user.id, groupId } },
  });
  if (!membership) {
    return NextResponse.json({ error: "Not a member of this group" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = settlementSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0].message },
      { status: 400 }
    );
  }

  const { fromId, toId, amount, note } = parsed.data;
  if (fromId === toId) {
    return NextResponse.json(
      { error: "Payer and receiver must be different people" },
      { status: 400 }
    );
  }

  const group = await prisma.group.findUnique({
    where: { id: groupId },
    include: {
      members: { select: { userId: true } },
      expenses: {
        select: {
          paidById: true,
          amount: true,
          splits: { select: { userId: true, amount: true } },
        },
      },
      settlements: { select: { fromId: true, toId: true, amount: true } },
    },
  });
  const memberIds = group?.members.map((m) => m.userId) ?? [];
  if (!memberIds.includes(fromId) || !memberIds.includes(toId)) {
    return NextResponse.json(
      { error: "Both people must be group members" },
      { status: 400 }
    );
  }

  // A repayment can't exceed what the payer owes overall, nor what the
  // receiver is owed overall — partial payments below that are fine.
  const net = computeNetBalances(memberIds, group!.expenses, group!.settlements);
  const maxPayable = round2(Math.min(-(net[fromId] ?? 0), net[toId] ?? 0));
  if (maxPayable <= 0) {
    return NextResponse.json(
      { error: "There's no outstanding debt to settle between these two" },
      { status: 400 }
    );
  }
  if (amount > maxPayable + 0.011) {
    return NextResponse.json(
      {
        error: `Amount exceeds the outstanding debt — at most ${maxPayable} can be settled`,
      },
      { status: 400 }
    );
  }

  const settlement = await prisma.settlement.create({
    data: { groupId, fromId, toId, amount: round2(amount), note },
    include: {
      from: { select: { name: true } },
      to: { select: { name: true } },
      group: { select: { currency: true } },
    },
  });

  publish({
    type: "settlement:added",
    groupId,
    actorId: user.id,
    message: `💸 ${settlement.from.name} paid ${settlement.to.name} ${formatMoney(
      settlement.amount,
      settlement.group.currency
    )}`,
  });

  return NextResponse.json({ settlement }, { status: 201 });
}
