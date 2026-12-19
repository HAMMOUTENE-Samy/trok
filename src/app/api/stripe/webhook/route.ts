import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isStripeConfigured, requireStripe } from "@/lib/stripe";
import { BOOST_DURATION_DAYS } from "@/lib/constants";
import Stripe from "stripe";

// IMPORTANT (§37/§53) : le backend ne considère jamais un paiement comme réussi uniquement
// parce que le frontend redirige vers une page "succès" (?status=success n'est jamais une
// preuve). Seuls les événements Stripe signés et vérifiés ici font foi.
//
// CORRECTION CRITIQUE (§13) : idempotence. Chaque event.id Stripe est enregistré dans
// StripeWebhookEvent (contrainte unique) AVANT traitement. Si Stripe renvoie le même
// événement deux fois (ce qui est un comportement normal et documenté de Stripe), la
// deuxième tentative d'insertion échoue (P2002) et on répond 200 sans rejouer les effets
// de bord — jamais deux abonnements ou deux boosts créés pour un seul paiement.
export async function POST(req: NextRequest) {
  if (!isStripeConfigured() || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json(
      { error: "Stripe configuration required", details: "STRIPE_WEBHOOK_SECRET manquant." },
      { status: 501 }
    );
  }

  const stripe = requireStripe();
  const signature = req.headers.get("stripe-signature");
  const rawBody = await req.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature ?? "", process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error("Signature Stripe invalide.");
    return NextResponse.json({ error: "Signature invalide." }, { status: 400 });
  }

  try {
    await prisma.stripeWebhookEvent.create({
      data: { stripeEventId: event.id, type: event.type }
    });
  } catch (err: any) {
    if (err?.code === "P2002") {
      // Événement déjà traité — on répond 200 pour que Stripe arrête de le renvoyer,
      // sans rejouer les effets de bord.
      return NextResponse.json({ received: true, duplicate: true });
    }
    throw err;
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const cs = event.data.object as Stripe.Checkout.Session;
      const kind = cs.metadata?.kind;
      const userId = cs.metadata?.userId;
      if (!userId) break;

      if (kind === "premium") {
        const subscriptionId = cs.subscription as string;
        await prisma.subscription.upsert({
          where: { userId },
          create: {
            userId,
            stripeCustomerId: cs.customer as string,
            stripeSubscriptionId: subscriptionId,
            status: "ACTIVE"
          },
          update: {
            stripeCustomerId: cs.customer as string,
            stripeSubscriptionId: subscriptionId,
            status: "ACTIVE"
          }
        });
      }

      if (kind === "boost" && cs.metadata?.boostId) {
        const now = new Date();
        const endsAt = new Date(now.getTime() + BOOST_DURATION_DAYS * 24 * 60 * 60 * 1000);
        // §14 : n'active que si le boost est encore PENDING_PAYMENT (idempotence supplémentaire
        // au niveau métier, en plus de la déduplication d'event.id ci-dessus).
        await prisma.boost.updateMany({
          where: { id: cs.metadata.boostId, status: "PENDING_PAYMENT" },
          data: {
            status: "ACTIVE",
            startsAt: now,
            endsAt,
            stripePaymentId: (cs.payment_intent as string) ?? undefined
          }
        });
      }
      break;
    }

    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      const existing = await prisma.subscription.findFirst({ where: { stripeSubscriptionId: sub.id } });
      if (existing) {
        await prisma.subscription.update({
          where: { userId: existing.userId },
          data: {
            status: mapStripeStatus(sub.status),
            currentPeriodEnd: new Date(sub.current_period_end * 1000),
            cancelAtPeriodEnd: sub.cancel_at_period_end
          }
        });
      }
      break;
    }

    case "invoice.payment_failed": {
      const invoice = event.data.object as Stripe.Invoice;
      const existing = await prisma.subscription.findFirst({ where: { stripeCustomerId: invoice.customer as string } });
      if (existing) {
        await prisma.subscription.update({ where: { userId: existing.userId }, data: { status: "PAST_DUE" } });
      }
      break;
    }

    default:
      break;
  }

  return NextResponse.json({ received: true });
}

function mapStripeStatus(status: Stripe.Subscription.Status) {
  switch (status) {
    case "active":
      return "ACTIVE" as const;
    case "past_due":
      return "PAST_DUE" as const;
    case "canceled":
      return "CANCELED" as const;
    case "trialing":
      return "TRIALING" as const;
    default:
      return "INCOMPLETE" as const;
  }
}
