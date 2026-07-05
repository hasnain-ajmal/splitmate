import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { publish } from "@/lib/events";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const expense = await prisma.expense.findUnique({
    where: { id },
    select: { id: true, paidById: true, groupId: true, description: true },
  });
  if (!expense) {
    return NextResponse.json({ error: "Expense not found" }, { status: 404 });
  }

  const membership = await prisma.groupMember.findUnique({
    where: { userId_groupId: { userId: user.id, groupId: expense.groupId } },
  });
  if (!membership) {
    return NextResponse.json({ error: "Not a member of this group" }, { status: 403 });
  }

  // Only the person who paid or a group admin can delete an expense.
  if (expense.paidById !== user.id && membership.role !== "admin") {
    return NextResponse.json(
      { error: "Only the payer or a group admin can delete this expense" },
      { status: 403 }
    );
  }

  await prisma.expense.delete({ where: { id } });

  publish({
    type: "expense:deleted",
    groupId: expense.groupId,
    actorId: user.id,
    message: `${user.name} deleted "${expense.description}"`,
  });

  return NextResponse.json({ ok: true });
}
