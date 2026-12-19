"use client";

import { useState } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email })
      });
      // Toujours afficher le même message, que le compte existe ou non (§11).
      setSent(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-2xl font-bold text-ink-900">Mot de passe oublié</h1>
      <p className="mt-1 text-sm text-ink-900/60">
        Indiquez votre email, nous vous enverrons un lien pour choisir un nouveau mot de passe.
      </p>

      {sent ? (
        <p className="mt-6 rounded-xl2 bg-trok-50 p-4 text-sm text-trok-700">
          Si un compte existe avec cet email, un lien de réinitialisation vient d'être envoyé.
        </p>
      ) : (
        <form onSubmit={onSubmit} className="mt-8 space-y-4">
          <label className="block text-sm font-medium text-ink-900/80">
            Email
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input mt-1" />
          </label>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-trok-600 px-4 py-3 text-sm font-semibold text-white hover:bg-trok-700 disabled:opacity-60"
          >
            {loading ? "Envoi…" : "Envoyer le lien"}
          </button>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-ink-900/60">
        <Link href="/login" className="font-medium text-trok-700">Retour à la connexion</Link>
      </p>
    </div>
  );
}
