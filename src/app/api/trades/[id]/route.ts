import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createNotification } from "@/lib/notifications";
import {
  requireSessionUser,
  requireTradeParticipant,
  requireOfferRecipient,
  requireOwnedActiveListings,
  isAuthzError
} from "@/lib/authorization";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireSessionUser();
  if (isAuthzError(auth)) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const tradeCheck = await requireTradeParticipant(params.id, auth.userId);
  if (isAuthzError(tradeCheck)) return NextResponse.json({ error: tradeCheck.error }, { status: tradeCheck.status });

  const trade = await prisma.trade.findUnique({
    where: { id: params.id },
    include: {
      offers: { include: { givenListings: true, requestedListings: true }, orderBy: { createdAt: "desc" } },
      userA: { include: { profile: true } },
      userB: { include: { profile: true } },
      messages: { orderBy: { createdAt: "asc" }, include: { sender: { include: { profile: true } } } },
      meeting: true,
      confirmations: true
    }
  });

  return NextResponse.json(trade);
}

// PATCH /api/trades/[id] — accepter, refuser, annuler, ou faire une contre-proposition
//
// Correction critique n°3 : chaque action vérifie précisément QUI a le droit de l'effectuer,
// via des fonctions d'autorisation centralisées et réutilisables (src/lib/authorization.ts)
// plutôt que des vérifications dupliquées et potentiellement incohérentes.
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireSessionUser();
  if (isAuthzError(auth)) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { userId } = auth;

  const tradeCheck = await requireTradeParticipant(params.id, userId);
  if (isAuthzError(tradeCheck)) return NextResponse.json({ error: tradeCheck.error }, { status: tradeCheck.status });
  const trade = tradeCheck;

  const body = await req.json();
  const action = body.action as "accept" | "decline" | "cancel" | "counter";

  async function releaseListings() {
    // Correction critique n°6 : une annonce ne redevient ACTIVE que si elle est
    // actuellement IN_TRADE (jamais si elle est déjà TRADED/ARCHIVED/HIDDEN par ailleurs).
    const listingIds = trade.offers.flatMap((o) => [
      ...o.givenListings.map((l) => l.id),
      ...o.requestedListings.map((l) => l.id)
    ]);
    await prisma.listing.updateMany({
      where: { id: { in: listingIds }, status: "IN_TRADE" },
      data: { status: "ACTIVE" }
    });
  }

  if (action === "accept") {
    // Seul le DESTINATAIRE de la dernière offre peut accepter (§5, test §47 TEST 2).
    const recipientCheck = await requireOfferRecipient(trade, userId);
    if (isAuthzError(recipientCheck)) return NextResponse.json({ error: recipientCheck.error }, { status: recipientCheck.status });

    if (trade.status !== "PROPOSED" && trade.status !== "COUNTERED") {
      return NextResponse.json({ error: "Cet échange ne peut plus être accepté." }, { status: 409 });
    }
    const updated = await prisma.trade.update({ where: { id: trade.id }, data: { status: "MEETING_PENDING" } });
    await createNotification({ userId: recipientCheck.otherUserId, type: "PROPOSAL_ACCEPTED", payload: { tradeId: trade.id } });
    return NextResponse.json(updated);
  }

  if (action === "decline") {
    const recipientCheck = await requireOfferRecipient(trade, userId);
    if (isAuthzError(recipientCheck)) return NextResponse.json({ error: recipientCheck.error }, { status: recipientCheck.status });

    const updated = await prisma.trade.update({
      where: { id: trade.id },
      data: { status: "DECLINED", cancelledAt: new Date() }
    });
    await releaseListings();
    await createNotification({ userId: recipientCheck.otherUserId, type: "PROPOSAL_DECLINED", payload: { tradeId: trade.id } });
    return NextResponse.json(updated);
  }

  if (action === "cancel") {
    // §5 : "cancel" — autorisé pour n'importe quel participant, mais uniquement tant que
    // l'échange n'est pas déjà terminé.
    if (trade.status === "COMPLETED") {
      return NextResponse.json({ error: "Un échange terminé ne peut plus être annulé." }, { status: 409 });
    }
    const otherUserId = trade.userAId === userId ? trade.userBId : trade.userAId;
    const updated = await prisma.trade.update({
      where: { id: trade.id },
      data: { status: "CANCELLED", cancelledAt: new Date() }
    });
    await releaseListings();
    await createNotification({ userId: otherUserId, type: "PROPOSAL_DECLINED", payload: { tradeId: trade.id } });
    return NextResponse.json(updated);
  }

  if (action === "counter") {
    // Seul le destinataire de la dernière offre peut contre-proposer.
    const recipientCheck = await requireOfferRecipient(trade, userId);
    if (isAuthzError(recipientCheck)) return NextResponse.json({ error: recipientCheck.error }, { status: recipientCheck.status });

    if (trade.status !== "PROPOSED" && trade.status !== "COUNTERED") {
      return NextResponse.json({ error: "Cet échange ne peut plus être contre-proposé." }, { status: 409 });
    }

    const { givenListingIds, requestedListingIds, note } = body;
    if (!Array.isArray(givenListingIds) || !Array.isArray(requestedListingIds)) {
      return NextResponse.json({ error: "Contre-proposition invalide." }, { status: 400 });
    }

    // Celui qui contre-propose ne peut donner que SES propres annonces (actives),
    // et ne peut demander que des annonces impliquées dans ce Trade (celles de l'autre
    // participant) — jamais une annonce arbitraire d'un tiers.
    const givenCheck = await requireOwnedActiveListings(givenListingIds, userId);
    if (isAuthzError(givenCheck)) return NextResponse.json({ error: givenCheck.error }, { status: givenCheck.status });

    const otherUserId = trade.userAId === userId ? trade.userBId : trade.userAId;
    const requestedCheck = await requireOwnedActiveListings(requestedListingIds, otherUserId);
    if (isAuthzError(requestedCheck)) return NextResponse.json({ error: requestedCheck.error }, { status: requestedCheck.status });

    await prisma.tradeOffer.create({
      data: {
        tradeId: trade.id,
        proposedById: userId,
        note,
        givenListings: { connect: givenListingIds.map((id: string) => ({ id })) },
        requestedListings: { connect: requestedListingIds.map((id: string) => ({ id })) }
      }
    });
    const updated = await prisma.trade.update({ where: { id: trade.id }, data: { status: "COUNTERED" } });
    await createNotification({ userId: otherUserId, type: "COUNTER_PROPOSAL", payload: { tradeId: trade.id } });
    return NextResponse.json(updated);
  }

  return NextResponse.json({ error: "Action inconnue." }, { status: 400 });
}
