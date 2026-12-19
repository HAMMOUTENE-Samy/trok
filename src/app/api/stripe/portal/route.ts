import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isStripeConfigured, requireStripe } from "@/lib/stripe";
import { requireSessionUser, isAuthzError } from "@/lib/authorization";

export async function POST() {
  const auth = await requireSessionUser();
  if (isAuthzError(auth)) return NextResponse.json({ error: auth.error }, { status: auth.status });

  if (!isStripeConfigured()) {
    return NextResponse.json(
      { error: "Stripe configuration required", details: "STRIPE_SECRET_KEY manquant." },
      { status: 501 }
    );
  }

  const subscription = await prisma.subscription.findUnique({ where: { userId: auth.userId } });
  if (!subscription?.stripeCustomerId) {
    return NextResponse.json({ error: "Aucun abonnement Stripe associé à ce compte." }, { status: 404 });
  }

  const stripe = requireStripe();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const portalSession = await stripe.billingPortal.sessions.create({
    customer: subscription.stripeCustomerId,
    return_url: `${appUrl}/premium`
  });

  return NextResponse.json({ url: portalSession.url });
}
