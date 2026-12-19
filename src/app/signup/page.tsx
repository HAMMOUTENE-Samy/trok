"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function SignupPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    displayName: "",
    email: "",
    password: "",
    confirmPassword: "",
    locationLabel: "",
    acceptedTerms: false
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });
      const data = await res.json();
      if (!res.ok) {
        setError(typeof data.error === "string" ? data.error : "Vérifiez les champs du formulaire.");
        return;
      }
      router.push("/login?registered=1");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-2xl font-bold text-ink-900">Bienvenue sur Trok 👋</h1>
      <p className="mt-1 text-sm text-ink-900/60">Créez votre compte pour publier et échanger.</p>

      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <Field label="Prénom / pseudo">
          <input
            required
            value={form.displayName}
            onChange={(e) => setForm({ ...form, displayName: e.target.value })}
            className="input"
          />
        </Field>
        <Field label="Email">
          <input
            required
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="input"
          />
        </Field>
        <Field label="Localisation générale (ville, quartier)">
          <input
            required
            value={form.locationLabel}
            onChange={(e) => setForm({ ...form, locationLabel: e.target.value })}
            className="input"
            placeholder="ex. Alger, Kouba"
          />
        </Field>
        <Field label="Mot de passe">
          <input
            required
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="input"
          />
        </Field>
        <Field label="Confirmer le mot de passe">
          <input
            required
            type="password"
            value={form.confirmPassword}
            onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
            className="input"
          />
        </Field>

        <label className="flex items-start gap-2 text-sm text-ink-900/70">
          <input
            required
            type="checkbox"
            checked={form.acceptedTerms}
            onChange={(e) => setForm({ ...form, acceptedTerms: e.target.checked })}
            className="mt-1"
          />
          J'accepte les{" "}
          <Link href="/legal/terms" className="underline">conditions d'utilisation</Link> et la{" "}
          <Link href="/legal/privacy" className="underline">politique de confidentialité</Link>.
        </label>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-full bg-trok-600 px-4 py-3 text-sm font-semibold text-white hover:bg-trok-700 disabled:opacity-60"
        >
          {loading ? "Création du compte…" : "Créer mon compte"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-900/60">
        Déjà un compte ? <Link href="/login" className="font-medium text-trok-700">Se connecter</Link>
      </p>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm font-medium text-ink-900/80">
      {label}
      <div className="mt-1">{children}</div>
    </label>
  );
}
