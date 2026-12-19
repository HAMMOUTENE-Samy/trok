import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("@/lib/prisma", () => ({
  prisma: { forbiddenKeyword: { findMany: vi.fn() } }
}));

import { prisma } from "@/lib/prisma";
import { moderateListingText } from "@/lib/moderation";

const mockedFindMany = prisma.forbiddenKeyword.findMany as unknown as ReturnType<typeof vi.fn>;

beforeEach(() => {
  mockedFindMany.mockReset();
});

describe("moderateListingText", () => {
  it("bloque un texte contenant un mot-clé configuré en base", async () => {
    mockedFindMany.mockResolvedValue([{ keyword: "arme à feu" }]);
    const hit = await moderateListingText("Je vends une arme à feu en bon état");
    expect(hit).toBe("arme à feu");
  });

  it("laisse passer un texte sans mot-clé interdit", async () => {
    mockedFindMany.mockResolvedValue([{ keyword: "arme à feu" }]);
    const hit = await moderateListingText("Je vends une Nintendo Switch en bon état");
    expect(hit).toBeNull();
  });

  it("retombe sur la liste par défaut si la table est vide (première installation)", async () => {
    mockedFindMany.mockResolvedValue([]);
    const hit = await moderateListingText("Je vends des stupéfiants");
    expect(hit).not.toBeNull();
  });

  it("est insensible à la casse", async () => {
    mockedFindMany.mockResolvedValue([{ keyword: "explosif" }]);
    const hit = await moderateListingText("ARTICLE EXPLOSIF NEUF");
    expect(hit).toBe("explosif");
  });
});
