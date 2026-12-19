import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { tradeOfferSchema } from "@/lib/validations";
import { createNotification } from "@/lib/notifications";
import { requireSessionUser, isAuthzError, requireOwnedActiveListings, requireNotBlocked } from "@/lib/authorization";
import { checkRateLimit, clientIp, RATE_LIMITS } from "@/lib/rate-limit";

// POST /api/trades — proposer un échange (§15)
//
// Correction critique n°5 et n°7 (race conditions) : la réservation des annonces est faite
// par un UPDATE conditionnel (updateMany ... WHERE status = 'ACTIVE') à l'intérieur d'une
// transaction, et on vérifie que le nombre de lignes affectées correspond exactement au
// nombre attendu. Si un autre échange a réservé une annonce entre le moment de la lecture
// et celui de l'écriture, l'updateMany affecte 0 ligne pour cette annonce et la transaction
// échoue proprement — jamais deux échanges ne peuvent réserver le même objet.
export async function POST(req: NextRequest) {
  const auth = await requireSessionUser();
  if (isAuthzError(auth)) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { userId } = auth;

  const rl = checkRateLimit(`trade:create:${userId}:${clientIp(req)}`, RATE_LIMITS.createTrade.limit, RATE_LIMITS.createTrade.windowMs);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Trop de propositions envoyées récemment. Réessayez plus tard." }, { status: 429 });
  }

  const body = await req.json();
  const parsed = tradeOfferSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const targetListing = await prisma.listing.findUnique({ where: { id: parsed.data.targetListingId } });
  if (!targetListing) {
    return NextResponse.json({ error: "Cette annonce est introuvable." }, { status: 404 });
  }
  if (targetListing.status !== "ACTIVE") {
    // Correction critique n°2 : l'annonce demandée doit être ACTIVE, jamais TRADED/IN_TRADE/ARCHIVED/HIDDEN.
    return NextResponse.json({ error: "Cette annonce n'est plus disponible." }, { status: 409 });
  }
  if (targetListing.ownerId === userId) {
    return NextResponse.json({ error: "Vous ne pouvez pas proposer un échange sur votre propre annonce." }, { status: 400 });
  }

  const blockCheck = await requireNotBlocked(userId, targetListing.ownerId);
  if (isAuthzError(blockCheck)) return NextResponse.json({ error: blockCheck.error }, { status: blockCheck.status });

  // Correction critique n°2 : toutes les annonces proposées doivent appartenir à
  // l'utilisateur connecté et être ACTIVE — jamais faire confiance au frontend.
  const givenListingsCheck = await requireOwnedActiveListings(parsed.data.givenListingIds, userId);
  if (isAuthzError(givenListingsCheck)) {
    return NextResponse.json({ error: givenListingsCheck.error }, { status: givenListingsCheck.status });
  }
  const givenListings = givenListingsCheck;

  const allListingIds = [...givenListings.map((l) => l.id), targetListing.id];

  try {
    const trade = await prisma.$transaction(async (tx) => {
      // Réservation atomique : seules les annonces encore ACTIVE à cet instant précis
      // sont basculées en IN_TRADE. Si une seule ne l'est plus, on annule tout (§7).
      const claimed = await tx.listing.updateMany({
        where: { id: { in: allListingIds }, status: "ACTIVE" },
        data: { status: "IN_TRADE" }
      });
      if (claimed.count !== allListingIds.length) {
        throw new ConcurrentClaimError();
      }

      return tx.trade.create({
        data: {
          userAId: userId,
          userBId: targetListing.ownerId,
          status: "PROPOSED",
          offers: {
            create: {
              proposedById: userId,
              note: parsed.data.note,
              givenListings: { connect: givenListings.map((l) => ({ id: l.id })) },
              requestedListings: { connect: [{ id: targetListing.id }] }
            }
          }
        },
        include: { offers: true }
      });
    });

    await createNotification({
      userId: targetListing.ownerId,
      type: "NEW_PROPOSAL",
      payload: { tradeId: trade.id, fromUserId: userId }
    });

    return NextResponse.json(trade, { status: 201 });
  } catch (err) {
    if (err instanceof ConcurrentClaimError) {
      return NextResponse.json(
        { error: "Une ou plusieurs annonces viennent d'être réservées par un autre échange. Rafraîchissez et réessayez." },
        { status: 409 }
      );
    }
    console.error(err);
    return NextResponse.json({ error: "Impossible de créer la proposition d'échange." }, { status: 500 });
  }
}

class ConcurrentClaimError extends Error {}

// GET /api/trades — liste des échanges de l'utilisateur connecté
export async function GET() {
  const auth = await requireSessionUser();
  if (isAuthzError(auth)) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { userId } = auth;

  const trades = await prisma.trade.findMany({
    where: { OR: [{ userAId: userId }, { userBId: userId }] },
    orderBy: { updatedAt: "desc" },
    include: {
      offers: { include: { givenListings: true, requestedListings: true }, orderBy: { createdAt: "desc" } },
      userA: { include: { profile: true } },
      userB: { include: { profile: true } }
    }
  });

  return NextResponse.json(trades);
}
