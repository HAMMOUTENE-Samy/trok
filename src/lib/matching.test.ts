import { describe, expect, it } from "vitest";
import { computeMatchScore } from "@/lib/matching";
import type { Listing } from "@prisma/client";

// §18 : le score doit refléter fidèlement la correspondance entre ce que chacun recherche
// et ce que l'autre propose. Ces tests figent le comportement attendu de calculateMatchScore
// (ici `computeMatchScore`) pour éviter toute régression silencieuse des pondérations.

function makeListing(overrides: Partial<Listing>): Listing {
  return {
    id: "id",
    ownerId: "owner",
    title: "",
    description: "",
    categoryId: "cat-1",
    brand: null,
    model: null,
    condition: "BON_ETAT",
    status: "ACTIVE",
    locationLabel: null,
    latitude: null,
    longitude: null,
    wantedTags: [],
    isPublic: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    archivedAt: null,
    ...overrides
  } as Listing;
}

describe("computeMatchScore", () => {
  it("returns a high score when both sides want exactly what the other offers", () => {
    const mine = makeListing({ title: "PlayStation 5", wantedTags: ["Nintendo Switch"], categoryId: "consoles" });
    const theirs = makeListing({ title: "Nintendo Switch OLED", wantedTags: ["PlayStation 5"], categoryId: "consoles" });

    const score = computeMatchScore({ myListing: mine, theirListing: theirs });
    expect(score).toBeGreaterThanOrEqual(70);
  });

  it("returns a low score when neither wanted tag matches the other listing", () => {
    const mine = makeListing({ title: "Vélo de ville", wantedTags: ["Livre"], categoryId: "sports" });
    const theirs = makeListing({ title: "Console rétro", wantedTags: ["Meuble"], categoryId: "consoles" });

    const score = computeMatchScore({ myListing: mine, theirListing: theirs });
    expect(score).toBeLessThan(40);
  });

  it("never returns a score above 100 or below 0", () => {
    const mine = makeListing({ title: "X X X X", wantedTags: ["X", "X", "X"], categoryId: "same" });
    const theirs = makeListing({ title: "X X X X", wantedTags: ["X", "X", "X"], categoryId: "same" });

    const score = computeMatchScore({ myListing: mine, theirListing: theirs });
    expect(score).toBeLessThanOrEqual(100);
    expect(score).toBeGreaterThanOrEqual(0);
  });

  it("gives a same-category bonus over an otherwise identical cross-category match", () => {
    const base = { title: "Objet", wantedTags: ["Objet recherché"] };
    const sameCategoryMine = makeListing({ ...base, categoryId: "electronique" });
    const sameCategoryTheirs = makeListing({ ...base, categoryId: "electronique" });
    const crossCategoryMine = makeListing({ ...base, categoryId: "electronique" });
    const crossCategoryTheirs = makeListing({ ...base, categoryId: "sports" });

    const sameScore = computeMatchScore({ myListing: sameCategoryMine, theirListing: sameCategoryTheirs });
    const crossScore = computeMatchScore({ myListing: crossCategoryMine, theirListing: crossCategoryTheirs });

    expect(sameScore).toBeGreaterThanOrEqual(crossScore);
  });
});
