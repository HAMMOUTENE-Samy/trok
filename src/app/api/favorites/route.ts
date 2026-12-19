import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSessionUser, isAuthzError } from "@/lib/authorization";
import { checkRateLimit, clientIp, RATE_LIMITS } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  const auth = await requireSessionUser();
  if (isAuthzError(auth)) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(`favorite:${auth.userId}:${clientIp(req)}`, RATE_LIMITS.favorite.limit, RATE_LIMITS.favorite.windowMs);
  if (!rl.allowed) return NextResponse.json({ error: "Trop de requêtes. Réessayez plus tard." }, { status: 429 });

  const { listingId } = await req.json();
  if (!listingId) return NextResponse.json({ error: "listingId requis." }, { status: 400 });

  await prisma.favorite.upsert({
    where: { userId_listingId: { userId: auth.userId, listingId } },
    create: { userId: auth.userId, listingId },
    update: {}
  });

  return NextResponse.json({ ok: true }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireSessionUser();
  if (isAuthzError(auth)) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { listingId } = await req.json();
  await prisma.favorite.deleteMany({ where: { userId: auth.userId, listingId } });
  return NextResponse.json({ ok: true });
}

export async function GET() {
  const auth = await requireSessionUser();
  if (isAuthzError(auth)) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const favorites = await prisma.favorite.findMany({
    where: { userId: auth.userId },
    include: { listing: { include: { images: { take: 1, orderBy: { position: "asc" } } } } }
  });

  return NextResponse.json(favorites);
}
