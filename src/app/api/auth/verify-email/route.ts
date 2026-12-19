import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashToken } from "@/lib/tokens";

export async function POST(req: NextRequest) {
  const { token } = await req.json();
  if (!token || typeof token !== "string") {
    return NextResponse.json({ error: "Token manquant." }, { status: 400 });
  }

  const tokenHash = hashToken(token);
  const record = await prisma.emailVerificationToken.findUnique({ where: { tokenHash } });

  if (!record) {
    return NextResponse.json({ error: "Ce lien de vérification est invalide." }, { status: 400 });
  }
  if (record.usedAt) {
    // §10 : empêcher la réutilisation — un lien déjà utilisé ne vérifie rien une seconde fois.
    return NextResponse.json({ error: "Ce lien de vérification a déjà été utilisé." }, { status: 400 });
  }
  if (record.expiresAt < new Date()) {
    return NextResponse.json({ error: "Ce lien de vérification a expiré. Demandez-en un nouveau." }, { status: 400 });
  }

  await prisma.$transaction([
    prisma.emailVerificationToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
    prisma.user.update({ where: { id: record.userId }, data: { emailVerifiedAt: new Date() } })
  ]);

  return NextResponse.json({ ok: true });
}
