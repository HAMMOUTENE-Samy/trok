import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";
import { DEFAULT_CATEGORIES, DEFAULT_FORBIDDEN_KEYWORDS } from "../src/lib/constants";

const prisma = new PrismaClient();

// §25/§50 : le seed ne doit JAMAIS créer automatiquement des comptes de démonstration
// (dont un compte admin connu) en production. Les données de référence (catégories,
// mots-clés interdits) sont sans risque et toujours créées ; les comptes/annonces/échanges
// fictifs ne le sont que si explicitement demandé.
const ALLOW_DEMO_DATA = process.env.NODE_ENV !== "production" || process.env.SEED_DEMO_DATA === "true";

// Toutes les données de démonstration ci-dessous sont fictives et servent uniquement au
// développement local (§39).
async function main() {
  console.log("Seed : catégories…");
  const categories: Record<string, string> = {};
  for (const name of DEFAULT_CATEGORIES) {
    const cat = await prisma.category.upsert({
      where: { slug: slugify(name) },
      create: { name, slug: slugify(name) },
      update: {}
    });
    categories[name] = cat.id;
  }

  console.log("Seed : mots-clés interdits…");
  for (const keyword of DEFAULT_FORBIDDEN_KEYWORDS) {
    await prisma.forbiddenKeyword.upsert({
      where: { keyword },
      create: { keyword },
      update: {}
    });
  }

  if (!ALLOW_DEMO_DATA) {
    console.log(
      "NODE_ENV=production et SEED_DEMO_DATA non défini à 'true' : les comptes et données de démonstration ne sont pas créés."
    );
    return;
  }

  console.log("Seed : utilisateurs de démonstration…");
  const passwordHash = await hash("Demo1234!", 12);

  const alex = await prisma.user.upsert({
    where: { email: "alex@demo.trok.app" },
    create: {
      email: "alex@demo.trok.app",
      passwordHash,
      emailVerifiedAt: new Date(),
      profile: { create: { displayName: "Alex", locationLabel: "Alger, Kouba", ratingAverage: 4.8, ratingCount: 12, tradesCompleted: 24, confirmationRate: 96 } }
    },
    update: {}
  });

  const sara = await prisma.user.upsert({
    where: { email: "sara@demo.trok.app" },
    create: {
      email: "sara@demo.trok.app",
      passwordHash,
      emailVerifiedAt: new Date(),
      profile: { create: { displayName: "Sara", locationLabel: "Alger, Hydra", ratingAverage: 4.6, ratingCount: 8, tradesCompleted: 10, confirmationRate: 90 } }
    },
    update: {}
  });

  const admin = await prisma.user.upsert({
    where: { email: "admin@demo.trok.app" },
    create: {
      email: "admin@demo.trok.app",
      passwordHash,
      role: "ADMIN",
      emailVerifiedAt: new Date(),
      profile: { create: { displayName: "Admin Trok", locationLabel: "Alger" } }
    },
    update: { role: "ADMIN" }
  });

  console.log("Seed : annonces…");
  const ps5 = await prisma.listing.create({
    data: {
      ownerId: alex.id,
      title: "PlayStation 5 + 2 manettes",
      description: "PS5 édition standard, très peu servie, avec 2 manettes DualSense.",
      categoryId: categories["Consoles"],
      condition: "TRES_BON_ETAT",
      wantedTags: ["Nintendo Switch", "vélo", "smartphone"],
      locationLabel: "Alger, Kouba",
      isPublic: true,
      images: { create: [{ url: "https://picsum.photos/seed/ps5/800/800", position: 0, isPrimary: true }] }
    }
  });

  const switchListing = await prisma.listing.create({
    data: {
      ownerId: sara.id,
      title: "Nintendo Switch OLED",
      description: "Switch modèle OLED, boîte d'origine, deux jeux inclus.",
      categoryId: categories["Consoles"],
      condition: "BON_ETAT",
      wantedTags: ["PlayStation 5", "jeux vidéo"],
      locationLabel: "Alger, Hydra",
      isPublic: true,
      images: { create: [{ url: "https://picsum.photos/seed/switch/800/800", position: 0, isPrimary: true }] }
    }
  });

  await prisma.listing.create({
    data: {
      ownerId: sara.id,
      title: "Vélo de ville",
      description: "Vélo de ville en bon état, entretien régulier.",
      categoryId: categories["Sports"],
      condition: "BON_ETAT",
      wantedTags: ["smartphone", "informatique"],
      locationLabel: "Alger, Hydra",
      isPublic: true,
      images: { create: [{ url: "https://picsum.photos/seed/velo/800/800", position: 0, isPrimary: true }] }
    }
  });

  console.log("Seed : échange de démonstration (terminé)…");
  const trade = await prisma.trade.create({
    data: {
      userAId: sara.id,
      userBId: alex.id,
      status: "COMPLETED",
      completedAt: new Date(),
      offers: {
        create: {
          proposedById: sara.id,
          givenListings: { connect: [{ id: switchListing.id }] },
          requestedListings: { connect: [{ id: ps5.id }] }
        }
      }
    }
  });

  await prisma.review.create({
    data: {
      tradeId: trade.id,
      authorId: alex.id,
      targetId: sara.id,
      communication: 5,
      punctuality: 5,
      itemAccuracy: 4,
      respect: 5,
      comment: "Échange très fluide, objet conforme à la description."
    }
  });

  console.log("Seed : signalement de démonstration…");
  await prisma.report.create({
    data: {
      authorId: alex.id,
      targetUserId: sara.id,
      reason: "AUTRE",
      details: "Signalement de test pour la modération.",
      priority: "LOW"
    }
  });

  console.log("Seed terminé. Comptes de démonstration (mot de passe : Demo1234!) :");
  console.log(` - ${alex.email}`);
  console.log(` - ${sara.email}`);
  console.log(` - ${admin.email} (admin)`);
}

function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
