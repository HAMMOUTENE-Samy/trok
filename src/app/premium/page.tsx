"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

const BENEFITS = [
  "Annonces illimitées (au lieu de 3 en gratuit)",
  "Accès prioritaire aux futures fonctionnalités Premium",
  "Badge Premium sur votre profil"
];

export default function PremiumPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [subscription, setSubscription] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!session?.user) return;
    fetch("/api/subscription").then((r) => (r.ok ? r.json() : null)).then(setSubscription);
  }, [session]);

  async function subscribe() {
    if (!session?.user) {
      router.push("/login");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "premium" })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(
          data.error === "Stripe configuration required"
            ? "Les paiements Premium ne sont pas encore configurés sur cette instance (voir README — variables STRIPE_*)."
            : data.error
        );
        return;
      }
      window.location.href = data.url;
    } finally {
      setLoading(false);
    }
  }

  async function manage() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/stripe/portal", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error);
        return;
      }
      window.location.href = data.url;
    } finally {
      setLoading(false);
    }
  }

  const isActive = subscription?.status === "ACTIVE";

  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center">
      <p className="text-sm font-semibold uppercase tracking-widest text-trok-600">Trok Premium</p>
      <h1 className="mt-2 text-4xl font-extrabold text-ink-900">10 € / mois</h1>

      <ul className="mt-8 space-y-2 text-left text-sm text-ink-900/80">
        {BENEFITS.map((b) => (
          <li key={b} className="flex items-start gap-2">
            <span className="text-trok-600">✓</span> {b}
          </li>
        ))}
      </ul>

      {error && <p className="mt-6 text-sm text-red-600">{error}</p>}

      <div className="mt-8">
        {isActive ? (
          <div className="rounded-xl2 border border-trok-200 bg-trok-50 p-5 text-left">
            <p className="text-sm font-semibold text-trok-700">Vous êtes Premium ✅</p>
            {subscription.currentPeriodEnd && (
              <p className="mt-1 text-xs text-ink-900/60">
                Prochain renouvellement : {new Date(subscription.currentPeriodEnd).toLocaleDateString("fr-FR")}
                {subscription.cancelAtPeriodEnd && " (annulation programmée à cette date)"}
              </p>
            )}
            <button
              onClick={manage}
              disabled={loading}
              className="mt-4 rounded-full bg-trok-600 px-5 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              Gérer mon abonnement
            </button>
          </div>
        ) : (
          <button
            onClick={subscribe}
            disabled={loading}
            className="rounded-full bg-trok-600 px-8 py-3 text-base font-semibold text-white hover:bg-trok-700 disabled:opacity-60"
          >
            {loading ? "Redirection…" : "Passer à Premium"}
          </button>
        )}
      </div>
    </div>
  );
}
