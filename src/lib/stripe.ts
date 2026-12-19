import Stripe from "stripe";

// IMPORTANT (voir §53 de la spec produit) : Trok ne doit jamais prétendre qu'un paiement
// a réussi si Stripe n'est pas réellement configuré. Toute route qui a besoin de Stripe
// doit appeler `requireStripe()` et laisser l'erreur remonter sous la forme d'un message
// clair "Stripe configuration required", plutôt que de simuler un succès.

let stripeClient: Stripe | null = null;

export function isStripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export function requireStripe(): Stripe {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new StripeNotConfiguredError();
  }
  if (!stripeClient) {
    stripeClient = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2024-06-20"
    });
  }
  return stripeClient;
}

export class StripeNotConfiguredError extends Error {
  constructor() {
    super("Stripe configuration required");
    this.name = "StripeNotConfiguredError";
  }
}
