import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminOrModerator, isAuthzError } from "@/lib/authorization";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const admin = await requireAdminOrModerator();
  if (isAuthzError(admin)) return NextResponse.json({ error: admin.error }, { status: admin.status });

  const body = await req.json();
  const decision = body.decision as string | undefined;
  const status = body.status as "RESOLVED" | "DISMISSED" | "IN_REVIEW";

  const report = await prisma.report.update({
    where: { id: params.id },
    data: { status, decision, resolvedAt: status === "RESOLVED" || status === "DISMISSED" ? new Date() : null }
  });

  await prisma.adminAction.create({
    data: {
      actorId: admin.userId,
      type: status === "RESOLVED" ? "REPORT_RESOLVED" : "REPORT_DISMISSED",
      targetType: "report",
      targetId: report.id,
      reason: decision
    }
  });

  return NextResponse.json(report);
}
