import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { generateInviteCode, CURRENCIES } from "@/lib/utils";

const createGroupSchema = z.object({
  name: z.string().trim().min(2, "Group name must be at least 2 characters").max(40),
  emoji: z.string().trim().min(1).max(8).default("🏠"),
  currency: z.enum(CURRENCIES).default("$"),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = createGroupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0].message },
      { status: 400 }
    );
  }

  // Invite codes are random; retry on the rare collision.
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const group = await prisma.group.create({
        data: {
          ...parsed.data,
          inviteCode: generateInviteCode(),
          members: { create: { userId: user.id, role: "admin" } },
        },
        select: { id: true, name: true, inviteCode: true },
      });
      return NextResponse.json({ group }, { status: 201 });
    } catch (e: unknown) {
      const isUniqueViolation =
        typeof e === "object" && e !== null && "code" in e && e.code === "P2002";
      if (!isUniqueViolation || attempt === 4) throw e;
    }
  }
  return NextResponse.json({ error: "Could not create group" }, { status: 500 });
}
