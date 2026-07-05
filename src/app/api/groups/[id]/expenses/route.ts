import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { round2, formatMoney, CATEGORIES } from "@/lib/utils";
import { publish } from "@/lib/events";

const expenseSchema = z.object({
  description: z.string().trim().min(1, "Description is required").max(100),
  amount: z.number().positive("Amount must be greater than zero").max(10_000_000),
  category: z.enum(CATEGORIES.map((c) => c.name)),
  paidById: z.string().min(1),
  date: z.iso.datetime().optional(),
  splits: z
    .array(z.object({ userId: z.string().min(1), amount: z.number().min(0) }))
    .min(1, "At least one person must share the expense"),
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
    include: { group: { select: { currency: true } } },
  });
  if (!membership) {
    return NextResponse.json({ error: "Not a member of this group" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = expenseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0].message },
      { status: 400 }
    );
  }

  const { description, amount, category, paidById, date, splits } = parsed.data;

  // Payer and every split participant must be group members.
  const memberIds = new Set(
    (
      await prisma.groupMember.findMany({
        where: { groupId },
        select: { userId: true },
      })
    ).map((m) => m.userId)
  );
  if (!memberIds.has(paidById)) {
    return NextResponse.json({ error: "Payer is not a group member" }, { status: 400 });
  }
  for (const s of splits) {
    if (!memberIds.has(s.userId)) {
      return NextResponse.json(
        { error: "Split includes someone outside the group" },
        { status: 400 }
      );
    }
  }
  const uniqueIds = new Set(splits.map((s) => s.userId));
  if (uniqueIds.size !== splits.length) {
    return NextResponse.json({ error: "Duplicate person in split" }, { status: 400 });
  }

  // Shares must add up to the total (tolerate one cent of rounding).
  const splitSum = round2(splits.reduce((sum, s) => sum + s.amount, 0));
  if (Math.abs(splitSum - round2(amount)) > 0.011) {
    return NextResponse.json(
      { error: `Split shares add up to ${splitSum}, but the total is ${amount}` },
      { status: 400 }
    );
  }

  const expense = await prisma.expense.create({
    data: {
      groupId,
      paidById,
      description,
      amount: round2(amount),
      category,
      date: date ? new Date(date) : new Date(),
      splits: {
        create: splits
          .filter((s) => s.amount > 0)
          .map((s) => ({ userId: s.userId, amount: round2(s.amount) })),
      },
    },
    include: { splits: true },
  });

  publish({
    type: "expense:added",
    groupId,
    actorId: user.id,
    message: `${user.name} added "${description}" — ${formatMoney(
      expense.amount,
      membership.group.currency
    )}`,
  });

  return NextResponse.json({ expense }, { status: 201 });
}
