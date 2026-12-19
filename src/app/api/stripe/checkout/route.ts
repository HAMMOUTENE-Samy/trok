import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isStripeConfigured, requireStripe, StripeNotConfiguredError } from "@/lib/stripe";
import { requireSessionUser, isAuthzError } from "@/lib/authorization";
import { checkRateLimit, clientIp, RATE_LIMITS } from "@/lib/rate-limit";

// POST /api/stripe/checkout  { kind: "premium" | "boost", listingId?: string }
export async function POST(req: NextRequest) {
  const auth = await requireSessionUser();
  if (isAuthzError(auth)) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { userId } = auth;

  const rl = checkRateLimit(`checkout:${userId}:${clientIp(req)}`, RATE_LIMITS.checkout.limit, RATE_LIMITS.checkout.windowMs);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Trop de tentatives de paiement. Réessayez plus tard." }, { status: 429 });
  }

  const userRecord = await prisma.user.findUnique({ where: { id: userId } });
  const userEmail = userRecord!.email;

  if (!isStripeConfigured()) {
    // Voir §53/§54 : on ne prétend jamais qu'un paiement a réussi si Stripe n'est pas configuré.
    return NextResponse.json(
      {
        error: "Stripe configuration required",
        details:
          "Définissez STRIPE_SECRET_KEY, STRIPE_PREMIUM_PRICE_ID et STRIPE_BOOST_PRICE_ID dans votre .env pour activer les paiements."
      },
      { status: 501 }
    );
  }

  const body = await req.json();
  const kind = body.kind as "premium" | "boost";
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  try {
    const stripe = requireStripe();

    if (kind === "premium") {
      if (!process.env.STRIPE_PREMIUM_PRICE_ID) {
        return NextResponse.json(
          { error: "Stripe configuration required", details: "STRIPE_PREMIUM_PRICE_ID manquant." },
          { status: 501 }
        );
      }

      // Réutilise le customer Stripe existant s'il y en a déjà un (évite les doublons).
      const existingSub = await prisma.subscription.findUnique({ where: { userId } });

      const checkoutSession = await stripe.checkout.sessions.create({
        mode: "subscription",
        customer: existingSub?.stripeCustomerId ?? undefined,
        customer_email: existingSub?.stripeCustomerId ? undefined : userEmail,
        line_items: [{ price: process.env.STRIPE_PREMIUM_PRICE_ID, quantity: 1 }],
        success_url: `${appUrl}/premium?status=success`,
        cancel_url: `${appUrl}/premium?status=cancelled`,
        metadata: { userId, kind: "premium" }
      });
      return NextResponse.json({ url: checkoutSession.url });
    }

    if (kind === "boost") {
      const listingId = body.listingId as string;
      const listing = await prisma.listing.findUnique({ where: { id: listingId } });
      if (!listing || listing.ownerId !== userId) {
        // Test métier §47 TEST 5 : impossible de booster l'annonce d'un autre utilisateur.
        return NextResponse.json({ error: "Annonce invalide." }, { status: 403 });
      }
      if (listing.status !== "ACTIVE") {
        // Impossible de booster une annonce TRADED, ARCHIVED, IN_TRADE ou HIDDEN (§14).
        return NextResponse.json(
          { error: "Seule une annonce active peut être boostée." },
          { status: 409 }
        );
      }
      if (!process.env.STRIPE_BOOST_PRICE_ID) {
        return NextResponse.json(
          { error: "Stripe configuration required", details: "STRIPE_BOOST_PRICE_ID manquant." },
          { status: 501 }
        );
      }

      const boost = await prisma.boost.create({
        data: { listingId, purchasedById: userId, status: "PENDING_PAYMENT" }
      });

      const checkoutSession = await stripe.checkout.sessions.create({
        mode: "payment",
        customer_email: userEmail,
        line_items: [{ price: process.env.STRIPE_BOOST_PRICE_ID, quantity: 1 }],
        success_url: `${appUrl}/listings/${listingId}?status=boost_success`,
        cancel_url: `${appUrl}/listings/${listingId}?status=boost_cancelled`,
        metadata: { userId, kind: "boost", boostId: boost.id, listingId }
      });
      return NextResponse.json({ url: checkoutSession.url });
    }

    return NextResponse.json({ error: "Type de paiement inconnu." }, { status: 400 });
  } catch (err) {
    if (err instanceof StripeNotConfiguredError) {
      return NextResponse.json({ error: err.message }, { status: 501 });
    }
    console.error(err);
    return NextResponse.json({ error: "Erreur lors de la création du paiement." }, { status: 500 });
  }
}
