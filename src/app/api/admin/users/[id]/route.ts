import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminOrModerator, isAuthzError } from "@/lib/authorization";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const admin = await requireAdminOrModerator();
  if (isAuthzError(admin)) return NextResponse.json({ error: admin.error }, { status: admin.status });

  const body = await req.json();
  const action = body.action as "suspend" | "ban" | "restore";

  const data: any = {};
  if (action === "suspend") data.suspendedAt = new Date();
  if (action === "ban") data.bannedAt = new Date();
  if (action === "restore") {
    data.suspendedAt = null;
    data.bannedAt = null;
  }

  const user = await prisma.user.update({ where: { id: params.id }, data });

  await prisma.adminAction.create({
    data: {
      actorId: admin.userId,
      type: action === "suspend" ? "USER_SUSPENDED" : action === "ban" ? "USER_BANNED" : "USER_RESTORED",
      targetType: "user",
      targetId: user.id,
      reason: body.reason
    }
  });

  return NextResponse.json({ id: user.id, suspendedAt: user.suspendedAt, bannedAt: user.bannedAt });
}
