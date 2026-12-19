import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSessionUser, isAuthzError } from "@/lib/authorization";

export async function GET() {
  const auth = await requireSessionUser();
  if (isAuthzError(auth)) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const subscription = await prisma.subscription.findUnique({ where: { userId: auth.userId } });
  return NextResponse.json(subscription);
}
