"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";

export default function FavoritesPage() {
  const { data: session } = useSession();
  const [favorites, setFavorites] = useState<any[]>([]);

  useEffect(() => {
    if (!session?.user) return;
    fetch("/api/favorites").then((r) => r.json()).then(setFavorites);
  }, [session]);

  if (!session?.user) {
    return <p className="mx-auto max-w-3xl px-4 py-16 text-center text-sm text-ink-900/60">Connectez-vous pour voir vos favoris.</p>;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="mb-6 text-xl font-bold text-ink-900">♡ Mes favoris</h1>
      {favorites.length === 0 ? (
        <p className="text-sm text-ink-900/60">Vous n'avez pas encore de favoris.</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {favorites.map((f) => (
            <Link
              key={f.id}
              href={`/listings/${f.listing.id}`}
              className="overflow-hidden rounded-xl2 border border-ink-900/5 bg-white shadow-sm"
            >
              <div className="aspect-square bg-ink-900/5">
                {f.listing.images[0] && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={f.listing.images[0].url} alt={f.listing.title} className="h-full w-full object-cover" />
                )}
              </div>
              <div className="p-3">
                <h3 className="line-clamp-1 text-sm font-semibold text-ink-900">{f.listing.title}</h3>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
