import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import type { Trade, TradeOffer, Listing } from "@prisma/client";

// Correction critique n°3 (§5) : centraliser toutes les vérifications d'autorisation
// des échanges ici, plutôt que de les dupliquer dans chaque route. Chaque fonction
// renvoie soit les données nécessaires, soit un objet d'erreur typé — jamais une
// exception silencieuse.

export type AuthzError = { error: string; status: number };
export type AuthzResult<T> = T | AuthzError;

export function isAuthzError<T>(r: AuthzResult<T>): r is AuthzError {
  return typeof r === "object" && r !== null && "error" in r && "status" in r;
}

export async function requireSessionUser(): Promise<AuthzResult<{ userId: string }>> {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id as string | undefined;
  if (!session?.user || !userId) {
    return { error: "Connexion requise.", status: 401 };
  }
  return { userId };
}

/** Vérifie que l'utilisateur connecté est bien un participant du Trade (A ou B). */
export async function requireTradeParticipant(
  tradeId: string,
  userId: string
): Promise<AuthzResult<Trade & { offers: (TradeOffer & { givenListings: Listing[]; requestedListings: Listing[] })[] }>> {
  const trade = await prisma.trade.findUnique({
    where: { id: tradeId },
    include: { offers: { include: { givenListings: true, requestedListings: true }, orderBy: { createdAt: "desc" } } }
  });
  if (!trade) return { error: "Échange introuvable.", status: 404 };
  if (trade.userAId !== userId && trade.userBId !== userId) {
    return { error: "Action non autorisée.", status: 403 };
  }
  return trade;
}

/**
 * Vérifie précisément qui a le droit d'accepter/refuser/contre-proposer.
 * Règle métier : seul le DESTINATAIRE de la dernière offre (celui qui ne l'a pas
 * proposée) peut accepter, refuser, ou contre-proposer. Celui qui vient d'envoyer une
 * offre doit attendre la réponse de l'autre — il ne peut pas s'auto-répondre.
 */
export async function requireOfferRecipient(
  trade: Trade & { offers: (TradeOffer & { givenListings: Listing[]; requestedListings: Listing[] })[] },
  userId: string
): Promise<AuthzResult<{ otherUserId: string }>> {
  const latestOffer = trade.offers[0];
  if (!latestOffer) return { error: "Aucune offre à traiter.", status: 400 };
  if (latestOffer.proposedById === userId) {
    return { error: "Vous ne pouvez pas répondre à votre propre proposition.", status: 403 };
  }
  const otherUserId = trade.userAId === userId ? trade.userBId : trade.userAId;
  return { otherUserId };
}

/** Vérifie que toutes les annonces données appartiennent bien à l'utilisateur et sont ACTIVE. */
export async function requireOwnedActiveListings(
  listingIds: string[],
  ownerId: string
): Promise<AuthzResult<Listing[]>> {
  if (listingIds.length === 0) {
    return { error: "Aucune annonce sélectionnée.", status: 400 };
  }
  const listings = await prisma.listing.findMany({ where: { id: { in: listingIds } } });
  if (listings.length !== listingIds.length) {
    return { error: "Une ou plusieurs annonces sont introuvables.", status: 404 };
  }
  const notOwned = listings.find((l) => l.ownerId !== ownerId);
  if (notOwned) {
    return { error: "Vous ne pouvez proposer que vos propres annonces.", status: 403 };
  }
  const notActive = listings.find((l) => l.status !== "ACTIVE");
  if (notActive) {
    return { error: `L'annonce "${notActive.title}" n'est plus disponible pour un échange.`, status: 409 };
  }
  return listings;
}

/** Vérifie que l'utilisateur est propriétaire d'une annonce donnée. */
export async function requireListingOwner(
  listingId: string,
  userId: string
): Promise<AuthzResult<Listing>> {
  const listing = await prisma.listing.findUnique({ where: { id: listingId } });
  if (!listing) return { error: "Annonce introuvable.", status: 404 };
  if (listing.ownerId !== userId) return { error: "Action non autorisée.", status: 403 };
  return listing;
}

/** Vérifie qu'aucun blocage n'existe entre les deux utilisateurs (§23). */
export async function requireNotBlocked(userAId: string, userBId: string): Promise<AuthzResult<true>> {
  const block = await prisma.block.findFirst({
    where: {
      OR: [
        { blockerId: userAId, blockedId: userBId },
        { blockerId: userBId, blockedId: userAId }
      ]
    }
  });
  if (block) {
    return { error: "Cette interaction n'est pas possible.", status: 403 };
  }
  return true;
}

export async function requireAdminOrModerator(): Promise<AuthzResult<{ userId: string; role: string }>> {
  const session = await getServerSession(authOptions);
  const role = (session?.user as any)?.role;
  const userId = (session?.user as any)?.id;
  if (!session?.user || !userId || (role !== "ADMIN" && role !== "MODERATOR")) {
    return { error: "Action non autorisée.", status: 403 };
  }
  return { userId, role };
}
