import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { listingSchema } from "@/lib/validations";
import { ACTIVE_LISTING_STATUSES, FREE_PLAN_MAX_ACTIVE_LISTINGS } from "@/lib/constants";
import { moderateListingText } from "@/lib/moderation";
import { requireSessionUser, isAuthzError } from "@/lib/authorization";
import { checkRateLimit, clientIp, RATE_LIMITS } from "@/lib/rate-limit";
import { redactListingLocation } from "@/lib/location-privacy";

// GET /api/listings — recherche avec filtres (§13/§19), pagination DB (jamais tout en mémoire)
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") ?? undefined;
  const categoryId = searchParams.get("categoryId") ?? undefined;
  const condition = searchParams.get("condition") ?? undefined;
  const sort = searchParams.get("sort") ?? "recent";
  const page = Math.max(1, Number(searchParams.get("page") ?? "1"));
  const pageSize = 24;

  const where: Prisma.ListingWhereInput = {
    status: "ACTIVE",
    isPublic: true
  };
  if (categoryId) where.categoryId = categoryId;
  if (condition) where.condition = condition as any;
  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
      { wantedTags: { has: q } }
    ];
  }

  const orderBy =
    sort === "popular"
      ? [{ favorites: { _count: "desc" as const } }]
      : [{ createdAt: "desc" as const }];

  const [listings, total] = await Promise.all([
    prisma.listing.findMany({
      where,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        images: { orderBy: { position: "asc" } },
        owner: { include: { profile: true } },
        boosts: { where: { status: "ACTIVE", endsAt: { gt: new Date() } } }
      }
    }),
    prisma.listing.count({ where })
  ]);

  const sorted = [...listings].sort((a, b) => (b.boosts.length > 0 ? 1 : 0) - (a.boosts.length > 0 ? 1 : 0));

  // §15 : jamais exposer latitude/longitude exactes dans une réponse API publique.
  const safe = sorted.map(redactListingLocation);

  return NextResponse.json({ listings: safe, total, page, pageSize });
}

// POST /api/listings — création d'une annonce
//
// CORRECTION CRITIQUE N°6/N°8 : la limite de 3 annonces gratuites est vérifiée ET appliquée
// à l'intérieur d'une transaction Postgres en isolation SERIALIZABLE. Si deux requêtes de
// création simultanées du même utilisateur tentent de dépasser la limite, Postgres détecte
// l'anomalie de sérialisation et fait échouer l'une des deux transactions (code P2034) —
// on renvoie alors une erreur claire plutôt que de laisser passer une 4e annonce.
export async function POST(req: NextRequest) {
  const auth = await requireSessionUser();
  if (isAuthzError(auth)) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { userId } = auth;

  const rl = checkRateLimit(`listing:create:${userId}:${clientIp(req)}`, RATE_LIMITS.createListing.limit, RATE_LIMITS.createListing.windowMs);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Trop d'annonces créées récemment. Réessayez plus tard." }, { status: 429 });
  }

  const body = await req.json();
  const parsed = listingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const forbiddenHit = await moderateListingText(`${parsed.data.title} ${parsed.data.description}`);
  if (forbiddenHit) {
    return NextResponse.json(
      { error: `Cette annonce ne peut pas être publiée : le mot-clé "${forbiddenHit}" est interdit sur Trok.` },
      { status: 422 }
    );
  }

  const { images, ...data } = parsed.data;

  try {
    const listing = await prisma.$transaction(
      async (tx) => {
        const subscription = await tx.subscription.findUnique({ where: { userId } });
        const isPremium = subscription?.status === "ACTIVE";

        if (!isPremium) {
          const activeCount = await tx.listing.count({
            where: { ownerId: userId, status: { in: [...ACTIVE_LISTING_STATUSES] } }
          });
          if (activeCount >= FREE_PLAN_MAX_ACTIVE_LISTINGS) {
            throw new FreePlanLimitError();
          }
        }

        return tx.listing.create({
          data: {
            ...data,
            ownerId: userId,
            images: { create: images.map((url, i) => ({ url, position: i, isPrimary: i === 0 })) }
          },
          include: { images: true }
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );

    return NextResponse.json(listing, { status: 201 });
  } catch (err) {
    if (err instanceof FreePlanLimitError) {
      return NextResponse.json(
        {
          error: `Le plan gratuit est limité à ${FREE_PLAN_MAX_ACTIVE_LISTINGS} annonces actives. Passez en Premium pour publier sans limite.`,
          code: "FREE_PLAN_LIMIT_REACHED"
        },
        { status: 403 }
      );
    }
    // P2034 = échec de sérialisation Postgres (deux créations concurrentes) : on demande de réessayer.
    if ((err as any)?.code === "P2034") {
      return NextResponse.json(
        { error: "Une autre de vos annonces est en cours de création. Réessayez dans un instant." },
        { status: 409 }
      );
    }
    console.error(err);
    return NextResponse.json({ error: "Impossible de publier l'annonce." }, { status: 500 });
  }
}

class FreePlanLimitError extends Error {}
