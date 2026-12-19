"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";

export default function TradesListPage() {
  const { data: session } = useSession();
  const [trades, setTrades] = useState<any[]>([]);

  useEffect(() => {
    if (!session?.user) return;
    fetch("/api/trades").then((r) => r.json()).then(setTrades);
  }, [session]);

  if (!session?.user) {
    return <p className="mx-auto max-w-3xl px-4 py-16 text-center text-sm text-ink-900/60">Connectez-vous pour voir vos échanges.</p>;
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="mb-6 text-xl font-bold text-ink-900">Mes échanges</h1>
      {trades.length === 0 ? (
        <p className="text-sm text-ink-900/60">Aucun échange pour le moment.</p>
      ) : (
        <div className="space-y-3">
          {trades.map((t) => {
            const other = t.userAId === (session.user as any).id ? t.userB : t.userA;
            const offer = t.offers?.[0];
            return (
              <Link
                key={t.id}
                href={`/trades/${t.id}`}
                className="block rounded-xl2 border border-ink-900/10 p-4 hover:bg-ink-900/5"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-ink-900">
                    Avec {other?.profile?.displayName ?? "un membre Trok"}
                  </p>
                  <span className="text-xs font-medium text-trok-700">{t.status}</span>
                </div>
                {offer && (
                  <p className="mt-1 text-xs text-ink-900/60">
                    {offer.givenListings?.map((l: any) => l.title).join(", ")} ↔{" "}
                    {offer.requestedListings?.map((l: any) => l.title).join(", ")}
                  </p>
                )}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
