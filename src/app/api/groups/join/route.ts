import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { publish } from "@/lib/events";

const joinSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .length(6, "Invite codes are 6 characters"),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = joinSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0].message },
      { status: 400 }
    );
  }

  const group = await prisma.group.findUnique({
    where: { inviteCode: parsed.data.code },
    select: { id: true, name: true },
  });
  if (!group) {
    return NextResponse.json(
      { error: "No group found with that code" },
      { status: 404 }
    );
  }

  const existing = await prisma.groupMember.findUnique({
    where: { userId_groupId: { userId: user.id, groupId: group.id } },
  });
  if (existing) {
    return NextResponse.json(
      { error: "You're already a member of this group" },
      { status: 409 }
    );
  }

  await prisma.groupMember.create({
    data: { userId: user.id, groupId: group.id },
  });

  publish({
    type: "member:joined",
    groupId: group.id,
    actorId: user.id,
    message: `👋 ${user.name} joined ${group.name}`,
  });

  return NextResponse.json({ group });
}
