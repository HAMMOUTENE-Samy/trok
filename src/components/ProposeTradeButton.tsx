"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

interface MyListing {
  id: string;
  title: string;
}

export default function ProposeTradeButton({ targetListingId }: { targetListingId: string }) {
  const { data: session } = useSession();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [myListings, setMyListings] = useState<MyListing[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function openPicker() {
    if (!session?.user) {
      router.push("/login");
      return;
    }
    setOpen(true);
    const res = await fetch(`/api/listings/mine`);
    if (res.ok) {
      const data = await res.json();
      setMyListings(data);
    }
  }

  async function submit() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/trades", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetListingId, givenListingIds: selected })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Impossible d'envoyer la proposition.");
        return;
      }
      router.push(`/trades/${data.id}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        onClick={openPicker}
        className="rounded-full bg-trok-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-trok-700"
      >
        🤝 Proposer un échange
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl2 bg-white p-6">
            <h2 className="text-lg font-bold text-ink-900">Choisissez ce que vous proposez</h2>
            {myListings.length === 0 ? (
              <p className="mt-3 text-sm text-ink-900/60">
                Vous n'avez pas encore d'annonce active. Publiez un objet pour pouvoir proposer un échange.
              </p>
            ) : (
              <div className="mt-3 max-h-64 space-y-2 overflow-y-auto">
                {myListings.map((l) => (
                  <label key={l.id} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={selected.includes(l.id)}
                      onChange={(e) =>
                        setSelected((prev) =>
                          e.target.checked ? [...prev, l.id] : prev.filter((id) => id !== l.id)
                        )
                      }
                    />
                    {l.title}
                  </label>
                ))}
              </div>
            )}
            {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button onClick={() => setOpen(false)} className="rounded-full px-4 py-2 text-sm">
                Annuler
              </button>
              <button
                onClick={submit}
                disabled={selected.length === 0 || loading}
                className="rounded-full bg-trok-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {loading ? "Envoi…" : "Envoyer la proposition"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
