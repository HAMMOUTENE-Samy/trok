import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createNotification } from "@/lib/notifications";
import { requireSessionUser, requireTradeParticipant, isAuthzError } from "@/lib/authorization";
import { shouldCompleteTrade } from "@/lib/trade-confirmation";

// POST /api/trades/[id]/confirm — un participant confirme que l'échange a bien eu lieu.
//
// CORRECTION CRITIQUE N°1 : chaque confirmation est enregistrée comme une ligne distincte
// dans TradeConfirmation, protégée par une contrainte unique (tradeId, userId). Un même
// utilisateur qui confirme deux fois se heurte à cette contrainte (P2002) et reçoit un
// message clair — cela ne fait JAMAIS avancer l'échange une deuxième fois. Le Trade ne
// passe à COMPLETED que lorsque le COMPTE de confirmations distinctes atteint 2, calculé
// à l'intérieur d'une transaction pour éviter toute condition de course entre les deux
// confirmations quasi simultanées des deux participants.
export async function POST(_req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireSessionUser();
  if (isAuthzError(auth)) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { userId } = auth;

  const tradeCheck = await requireTradeParticipant(params.id, userId);
  if (isAuthzError(tradeCheck)) return NextResponse.json({ error: tradeCheck.error }, { status: tradeCheck.status });
  const trade = tradeCheck;

  if (!["MEETING_PENDING", "AWAITING_CONFIRMATION"].includes(trade.status)) {
    return NextResponse.json({ error: "Cet échange n'est pas en attente de confirmation." }, { status: 409 });
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      // La contrainte unique (tradeId, userId) empêche la double confirmation par la
      // même personne : ce create échoue avec P2002 si elle a déjà confirmé (test §47 TEST 3).
      await tx.tradeConfirmation.create({
        data: { tradeId: trade.id, userId }
      });

      const confirmations = await tx.tradeConfirmation.findMany({ where: { tradeId: trade.id } });
      const bothConfirmed = shouldCompleteTrade(confirmations.length);

      if (!bothConfirmed) {
        const updated = await tx.trade.update({
          where: { id: trade.id },
          data: { status: "AWAITING_CONFIRMATION" }
        });
        return { updated, completed: false as const };
      }

      // Correction critique n°1 & n°6 : passage à COMPLETED + TRADED atomique, uniquement
      // lorsque les deux confirmations existent réellement en base (jamais sur la foi
      // d'une seule confirmation, cf. test §47 TEST 7).
      const listingIds = trade.offers.flatMap((o) => [
        ...o.givenListings.map((l) => l.id),
        ...o.requestedListings.map((l) => l.id)
      ]);

      const updated = await tx.trade.update({
        where: { id: trade.id },
        data: { status: "COMPLETED", completedAt: new Date() }
      });
      await tx.listing.updateMany({ where: { id: { in: listingIds } }, data: { status: "TRADED" } });
      await tx.profile.update({ where: { userId: trade.userAId }, data: { tradesCompleted: { increment: 1 } } });
      await tx.profile.update({ where: { userId: trade.userBId }, data: { tradesCompleted: { increment: 1 } } });

      return { updated, completed: true as const };
    });

    if (result.completed) {
      const otherUserId = trade.userAId === userId ? trade.userBId : trade.userAId;
      await createNotification({ userId: otherUserId, type: "TRADE_COMPLETED", payload: { tradeId: trade.id } });
    }

    return NextResponse.json(result.updated);
  } catch (err: any) {
    if (err?.code === "P2002") {
      // Contrainte unique (tradeId, userId) violée : cet utilisateur a déjà confirmé.
      return NextResponse.json(
        { error: "Vous avez déjà confirmé cet échange. En attente de la confirmation de l'autre participant." },
        { status: 409 }
      );
    }
    console.error(err);
    return NextResponse.json({ error: "Impossible de confirmer l'échange." }, { status: 500 });
  }
}
