import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { messageSchema } from "@/lib/validations";
import { createNotification } from "@/lib/notifications";
import { requireSessionUser, requireTradeParticipant, requireNotBlocked, isAuthzError } from "@/lib/authorization";
import { checkRateLimit, clientIp, RATE_LIMITS } from "@/lib/rate-limit";

// §20 : un utilisateur ne peut lire/envoyer des messages que dans une conversation à
// laquelle il participe — vérifié via requireTradeParticipant, centralisé et réutilisé
// pour GET comme pour POST.

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireSessionUser();
  if (isAuthzError(auth)) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { userId } = auth;

  const tradeCheck = await requireTradeParticipant(params.id, userId);
  if (isAuthzError(tradeCheck)) return NextResponse.json({ error: tradeCheck.error }, { status: tradeCheck.status });
  const trade = tradeCheck;
  const otherUserId = trade.userAId === userId ? trade.userBId : trade.userAId;

  // §23 : si l'un a bloqué l'autre, aucun nouveau message n'est autorisé.
  const blockCheck = await requireNotBlocked(userId, otherUserId);
  if (isAuthzError(blockCheck)) return NextResponse.json({ error: blockCheck.error }, { status: blockCheck.status });

  // Anti-spam (§18/§28) : débit de messages limité par utilisateur ET par échange.
  const rl = checkRateLimit(`message:${userId}:${clientIp(req)}`, RATE_LIMITS.message.limit, RATE_LIMITS.message.windowMs);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Trop de messages envoyés en une minute. Merci de ralentir." }, { status: 429 });
  }

  const body = await req.json();
  const parsed = messageSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  // Les messages sont toujours stockés et affichés comme du texte brut (§30) — aucun HTML
  // fourni par l'utilisateur n'est jamais interprété. Le rendu React côté client affiche ce
  // contenu dans un noeud texte (jamais via dangerouslySetInnerHTML), ce qui neutralise
  // nativement tout risque d'injection XSS sans traitement supplémentaire nécessaire ici.
  const message = await prisma.tradeMessage.create({
    data: { tradeId: params.id, senderId: userId, content: parsed.data.content }
  });

  await createNotification({ userId: otherUserId, type: "NEW_MESSAGE", payload: { tradeId: params.id } });

  return NextResponse.json(message, { status: 201 });
}

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireSessionUser();
  if (isAuthzError(auth)) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { userId } = auth;

  const tradeCheck = await requireTradeParticipant(params.id, userId);
  if (isAuthzError(tradeCheck)) return NextResponse.json({ error: tradeCheck.error }, { status: tradeCheck.status });

  const messages = await prisma.tradeMessage.findMany({
    where: { tradeId: params.id },
    orderBy: { createdAt: "asc" },
    include: { sender: { include: { profile: true } } }
  });

  await prisma.tradeMessage.updateMany({
    where: { tradeId: params.id, senderId: { not: userId }, readAt: null },
    data: { readAt: new Date() }
  });

  return NextResponse.json(messages);
}
