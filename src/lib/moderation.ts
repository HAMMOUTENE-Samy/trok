import { prisma } from "@/lib/prisma";
import { DEFAULT_FORBIDDEN_KEYWORDS } from "@/lib/constants";

// V1 : règles simples et fiables plutôt qu'une IA complexe inutile (§40).
// La liste vit en base (table ForbiddenKeyword) pour rester modifiable sans redéploiement (§24).
// Si la table est vide (première installation), on retombe sur une liste par défaut.

export async function moderateListingText(text: string): Promise<string | null> {
  const normalized = text.toLowerCase();

  const configured = await prisma.forbiddenKeyword.findMany();
  const keywords = configured.length > 0
    ? configured.map((k) => k.keyword.toLowerCase())
    : DEFAULT_FORBIDDEN_KEYWORDS.map((k) => k.toLowerCase());

  const hit = keywords.find((k) => normalized.includes(k));
  return hit ?? null;
}
