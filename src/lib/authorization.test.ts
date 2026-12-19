import { describe, expect, it, vi, beforeEach } from "vitest";

// On mocke Prisma entièrement : ces tests vérifient la LOGIQUE d'autorisation
// (src/lib/authorization.ts) indépendamment d'une vraie base de données. Voir le README
// pour la limitation connue de cet environnement (impossible de générer le client Prisma
// ici faute d'accès réseau à binaries.prisma.sh) — sur une machine avec un accès réseau
// normal, ajoutez en complément des tests d'intégration contre une vraie base Postgres de
// test pour couvrir les contraintes uniques (ex. double confirmation, §47 TEST 3).
vi.mock("@/lib/prisma", () => ({
  prisma: {
    trade: { findUnique: vi.fn() },
    listing: { findMany: vi.fn(), findUnique: vi.fn() },
    block: { findFirst: vi.fn() }
  }
}));

import { prisma } from "@/lib/prisma";
import {
  requireOwnedActiveListings,
  requireOfferRecipient,
  requireListingOwner,
  requireTradeParticipant,
  requireNotBlocked,
  isAuthzError
} from "@/lib/authorization";

const mockedListingFindMany = prisma.listing.findMany as unknown as ReturnType<typeof vi.fn>;
const mockedListingFindUnique = prisma.listing.findUnique as unknown as ReturnType<typeof vi.fn>;
const mockedTradeFindUnique = prisma.trade.findUnique as unknown as ReturnType<typeof vi.fn>;
const mockedBlockFindFirst = prisma.block.findFirst as unknown as ReturnType<typeof vi.fn>;

beforeEach(() => {
  mockedListingFindMany.mockReset();
  mockedListingFindUnique.mockReset();
  mockedTradeFindUnique.mockReset();
  mockedBlockFindFirst.mockReset();
});

describe("§47 TEST 1 — A ne peut pas proposer l'annonce de B", () => {
  it("refuse si l'une des annonces sélectionnées n'appartient pas à l'utilisateur", async () => {
    mockedListingFindMany.mockResolvedValue([
      { id: "listing-B", ownerId: "user-B", status: "ACTIVE", title: "Objet de B" }
    ]);

    const result = await requireOwnedActiveListings(["listing-B"], "user-A");

    expect(isAuthzError(result)).toBe(true);
    if (isAuthzError(result)) {
      expect(result.status).toBe(403);
    }
  });

  it("autorise quand toutes les annonces appartiennent bien à l'utilisateur et sont ACTIVE", async () => {
    mockedListingFindMany.mockResolvedValue([
      { id: "listing-A1", ownerId: "user-A", status: "ACTIVE", title: "Objet de A" }
    ]);

    const result = await requireOwnedActiveListings(["listing-A1"], "user-A");

    expect(isAuthzError(result)).toBe(false);
  });
});

describe("§47 TEST 2 — A ne peut pas accepter une proposition destinée à B", () => {
  it("refuse quand l'utilisateur est celui qui a proposé la dernière offre", () => {
    const trade = {
      userAId: "user-A",
      userBId: "user-B",
      offers: [{ proposedById: "user-A" }]
    } as any;

    const result = requireOfferRecipient(trade, "user-A");
    return result.then((r) => {
      expect(isAuthzError(r)).toBe(true);
      if (isAuthzError(r)) expect(r.status).toBe(403);
    });
  });

  it("autorise le destinataire (celui qui n'a pas proposé la dernière offre)", async () => {
    const trade = {
      userAId: "user-A",
      userBId: "user-B",
      offers: [{ proposedById: "user-A" }]
    } as any;

    const result = await requireOfferRecipient(trade, "user-B");
    expect(isAuthzError(result)).toBe(false);
  });
});

describe("§47 TEST 4 — impossible de réutiliser une annonce IN_TRADE dans un nouvel échange", () => {
  it("refuse une annonce dont le statut n'est pas ACTIVE", async () => {
    mockedListingFindMany.mockResolvedValue([
      { id: "listing-1", ownerId: "user-A", status: "IN_TRADE", title: "Déjà engagée" }
    ]);

    const result = await requireOwnedActiveListings(["listing-1"], "user-A");

    expect(isAuthzError(result)).toBe(true);
    if (isAuthzError(result)) expect(result.status).toBe(409);
  });
});

describe("§47 TEST 5 — A ne peut pas agir sur l'annonce de B (ex. la booster)", () => {
  it("requireListingOwner refuse si l'annonce appartient à quelqu'un d'autre", async () => {
    mockedListingFindUnique.mockResolvedValue({ id: "listing-B", ownerId: "user-B", status: "ACTIVE" });

    const result = await requireListingOwner("listing-B", "user-A");

    expect(isAuthzError(result)).toBe(true);
    if (isAuthzError(result)) expect(result.status).toBe(403);
  });
});

describe("requireTradeParticipant — accès aux échanges restreint aux participants", () => {
  it("refuse un utilisateur qui n'est ni userA ni userB", async () => {
    mockedTradeFindUnique.mockResolvedValue({
      id: "trade-1",
      userAId: "user-A",
      userBId: "user-B",
      offers: []
    });

    const result = await requireTradeParticipant("trade-1", "user-C");

    expect(isAuthzError(result)).toBe(true);
    if (isAuthzError(result)) expect(result.status).toBe(403);
  });

  it("autorise un participant réel de l'échange", async () => {
    mockedTradeFindUnique.mockResolvedValue({
      id: "trade-1",
      userAId: "user-A",
      userBId: "user-B",
      offers: []
    });

    const result = await requireTradeParticipant("trade-1", "user-A");
    expect(isAuthzError(result)).toBe(false);
  });

  it("renvoie une erreur 404 si l'échange n'existe pas", async () => {
    mockedTradeFindUnique.mockResolvedValue(null);
    const result = await requireTradeParticipant("inconnu", "user-A");
    expect(isAuthzError(result)).toBe(true);
    if (isAuthzError(result)) expect(result.status).toBe(404);
  });
});

describe("§23 — blocage empêche une nouvelle interaction", () => {
  it("refuse si l'un des deux utilisateurs a bloqué l'autre", async () => {
    mockedBlockFindFirst.mockResolvedValue({ id: "block-1", blockerId: "user-B", blockedId: "user-A" });

    const result = await requireNotBlocked("user-A", "user-B");

    expect(isAuthzError(result)).toBe(true);
    if (isAuthzError(result)) expect(result.status).toBe(403);
  });

  it("autorise quand aucun blocage n'existe", async () => {
    mockedBlockFindFirst.mockResolvedValue(null);
    const result = await requireNotBlocked("user-A", "user-B");
    expect(isAuthzError(result)).toBe(false);
  });
});
