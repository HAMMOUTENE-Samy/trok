import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { reviewSchema } from "@/lib/validations";
import { createNotification } from "@/lib/notifications";
import { requireSessionUser, isAuthzError } from "@/lib/authorization";

// POST /api/reviews — noter l'autre utilisateur après un échange terminé (§21)
// Règles strictes (test §47 TEST 6) : impossible de noter quelqu'un sans avoir réalisé un
// échange COMPLETED avec lui, impossible de s'auto-évaluer (le targetId est toujours dérivé
// du Trade, jamais fourni par le client), et un seul avis par échange et par auteur
// (contrainte unique tradeId_authorId).
export async function POST(req: NextRequest) {
  const auth = await requireSessionUser();
  if (isAuthzError(auth)) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { userId } = auth;

  const body = await req.json();
  const tradeId = body.tradeId as string;
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success || !tradeId) {
    return NextResponse.json({ error: parsed.success ? "tradeId requis" : parsed.error.flatten() }, { status: 400 });
  }

  const trade = await prisma.trade.findUnique({ where: { id: tradeId } });
  if (!trade || trade.status !== "COMPLETED") {
    return NextResponse.json(
      { error: "Vous ne pouvez noter un utilisateur qu'après un échange terminé et confirmé." },
      { status: 403 }
    );
  }
  if (trade.userAId !== userId && trade.userBId !== userId) {
    return NextResponse.json({ error: "Action non autorisée." }, { status: 403 });
  }
  const targetId = trade.userAId === userId ? trade.userBId : trade.userAId;

  const existing = await prisma.review.findUnique({
    where: { tradeId_authorId: { tradeId, authorId: userId } }
  });
  if (existing) {
    return NextResponse.json({ error: "Vous avez déjà noté cet échange." }, { status: 409 });
  }

  const review = await prisma.review.create({
    data: {
      tradeId,
      authorId: userId,
      targetId,
      communication: parsed.data.communication,
      punctuality: parsed.data.punctuality,
      itemAccuracy: parsed.data.itemAccuracy,
      respect: parsed.data.respect,
      comment: parsed.data.comment
    }
  });

  const allReviews = await prisma.review.findMany({ where: { targetId } });
  const avg =
    allReviews.reduce(
      (sum, r) => sum + (r.communication + r.punctuality + r.itemAccuracy + r.respect) / 4,
      0
    ) / allReviews.length;

  const completedTrades = await prisma.trade.count({
    where: { OR: [{ userAId: targetId }, { userBId: targetId }], status: "COMPLETED" }
  });
  const allTradesInvolved = await prisma.trade.count({
    where: {
      OR: [{ userAId: targetId }, { userBId: targetId }],
      status: { in: ["COMPLETED", "CANCELLED", "DECLINED"] }
    }
  });
  const confirmationRate = allTradesInvolved > 0 ? (completedTrades / allTradesInvolved) * 100 : 0;

  await prisma.profile.update({
    where: { userId: targetId },
    data: {
      ratingAverage: Math.round(avg * 10) / 10,
      ratingCount: allReviews.length,
      confirmationRate: Math.round(confirmationRate)
    }
  });

  await createNotification({ userId: targetId, type: "NEW_REVIEW", payload: { tradeId, reviewId: review.id } });

  return NextResponse.json(review, { status: 201 });
}
