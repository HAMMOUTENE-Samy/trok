import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSessionUser, isAuthzError } from "@/lib/authorization";

export async function POST(req: NextRequest) {
  const auth = await requireSessionUser();
  if (isAuthzError(auth)) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { userId: targetId } = await req.json();
  if (!targetId || targetId === auth.userId) {
    return NextResponse.json({ error: "Utilisateur invalide." }, { status: 400 });
  }

  await prisma.block.upsert({
    where: { blockerId_blockedId: { blockerId: auth.userId, blockedId: targetId } },
    create: { blockerId: auth.userId, blockedId: targetId },
    update: {}
  });

  return NextResponse.json({ ok: true }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireSessionUser();
  if (isAuthzError(auth)) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { userId: targetId } = await req.json();
  await prisma.block.deleteMany({ where: { blockerId: auth.userId, blockedId: targetId } });
  return NextResponse.json({ ok: true });
}

// §23 : la liste des utilisateurs bloqués n'est jamais exposée publiquement — uniquement
// à son propriétaire, sur sa propre requête.
export async function GET() {
  const auth = await requireSessionUser();
  if (isAuthzError(auth)) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const blocks = await prisma.block.findMany({
    where: { blockerId: auth.userId },
    include: { blocked: { include: { profile: true } } }
  });

  return NextResponse.json(
    blocks.map((b: { blockedId: string; blocked: { profile: { displayName: string } | null } }) => ({
      userId: b.blockedId,
      displayName: b.blocked.profile?.displayName
    }))
  );
}
