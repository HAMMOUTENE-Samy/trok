"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

export default function VerifyEmailPage() {
  const params = useSearchParams();
  const token = params.get("token");
  const [state, setState] = useState<"loading" | "success" | "error">("loading");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setState("error");
      setError("Lien de vérification incomplet.");
      return;
    }
    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token })
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          setState("error");
          setError(data.error ?? "Impossible de vérifier cet email.");
          return;
        }
        setState("success");
      })
      .catch(() => {
        setState("error");
        setError("Une erreur est survenue.");
      });
  }, [token]);

  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      {state === "loading" && <p className="text-sm text-ink-900/60">Vérification en cours…</p>}
      {state === "success" && (
        <>
          <h1 className="text-2xl font-bold text-ink-900">Email vérifié ✅</h1>
          <p className="mt-2 text-sm text-ink-900/60">Votre adresse email est maintenant confirmée.</p>
          <Link href="/login" className="mt-6 inline-block rounded-full bg-trok-600 px-6 py-3 text-sm font-semibold text-white">
            Se connecter
          </Link>
        </>
      )}
      {state === "error" && (
        <>
          <h1 className="text-2xl font-bold text-ink-900">Lien invalide</h1>
          <p className="mt-2 text-sm text-red-600">{error}</p>
          <Link href="/login" className="mt-6 inline-block text-sm font-medium text-trok-700 underline">
            Retour à la connexion
          </Link>
        </>
      )}
    </div>
  );
}
