import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminOrModerator, isAuthzError } from "@/lib/authorization";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const admin = await requireAdminOrModerator();
  if (isAuthzError(admin)) return NextResponse.json({ error: admin.error }, { status: admin.status });

  const body = await req.json();
  const action = body.action as "hide" | "delete" | "restore";

  const status = action === "hide" ? "HIDDEN" : action === "delete" ? "ARCHIVED" : "ACTIVE";
  const listing = await prisma.listing.update({ where: { id: params.id }, data: { status } });

  await prisma.adminAction.create({
    data: {
      actorId: admin.userId,
      type: action === "hide" ? "LISTING_HIDDEN" : action === "delete" ? "LISTING_DELETED" : "LISTING_RESTORED",
      targetType: "listing",
      targetId: listing.id,
      reason: body.reason
    }
  });

  return NextResponse.json(listing);
}
