"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

const REASONS = [
  { value: "ARNAQUE", label: "Arnaque" },
  { value: "FAUX_PROFIL", label: "Faux profil" },
  { value: "ANNONCE_TROMPEUSE", label: "Annonce trompeuse" },
  { value: "OBJET_INTERDIT", label: "Objet interdit" },
  { value: "COMPORTEMENT_INAPPROPRIE", label: "Comportement inapproprié" },
  { value: "SPAM", label: "Spam" },
  { value: "HARCELEMENT", label: "Harcèlement" },
  { value: "AUTRE", label: "Autre" }
];

export default function ReportButton({
  listingId,
  targetUserId
}: {
  listingId?: string;
  targetUserId?: string;
}) {
  const { data: session } = useSession();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("ARNAQUE");
  const [details, setDetails] = useState("");
  const [sent, setSent] = useState(false);

  function openModal() {
    if (!session?.user) {
      router.push("/login");
      return;
    }
    setOpen(true);
  }

  async function submit() {
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listingId, targetUserId, reason, details })
    });
    if (res.ok) setSent(true);
  }

  return (
    <>
      <button
        onClick={openModal}
        className="rounded-full border border-ink-900/15 px-4 py-2.5 text-sm font-medium text-ink-900/70 hover:bg-ink-900/5"
      >
        🚨 Signaler
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl2 bg-white p-6">
            {sent ? (
              <>
                <h2 className="text-lg font-bold text-ink-900">Signalement envoyé</h2>
                <p className="mt-2 text-sm text-ink-900/60">
                  Merci, notre équipe de modération va examiner ce signalement.
                </p>
                <button onClick={() => setOpen(false)} className="mt-5 rounded-full bg-trok-600 px-4 py-2 text-sm font-semibold text-white">
                  Fermer
                </button>
              </>
            ) : (
              <>
                <h2 className="text-lg font-bold text-ink-900">Signaler</h2>
                <select value={reason} onChange={(e) => setReason(e.target.value)} className="input mt-3">
                  {REASONS.map((r) => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
                <textarea
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Détails (optionnel)"
                  className="input mt-3"
                  rows={3}
                />
                <div className="mt-5 flex justify-end gap-2">
                  <button onClick={() => setOpen(false)} className="rounded-full px-4 py-2 text-sm">
                    Annuler
                  </button>
                  <button onClick={submit} className="rounded-full bg-trok-600 px-4 py-2 text-sm font-semibold text-white">
                    Envoyer
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
