import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function ProfilePage({ params }: { params: { id: string } }) {
  const user = await prisma.user.findUnique({
    where: { id: params.id },
    include: {
      profile: true,
      listings: { where: { status: "ACTIVE" }, include: { images: { take: 1 } } }
    }
  });

  if (!user || !user.profile) notFound();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex items-center gap-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-trok-100 text-xl font-bold text-trok-700">
          {user.profile.displayName.charAt(0).toUpperCase()}
        </div>
        <div>
          <h1 className="text-xl font-bold text-ink-900">{user.profile.displayName}</h1>
          <p className="text-sm text-ink-900/60">{user.profile.locationLabel}</p>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-4 text-sm">
        <Stat label={`⭐ ${user.profile.ratingAverage.toFixed(1)}/5`} sub={`${user.profile.ratingCount} avis`} />
        <Stat label={`🤝 ${user.profile.tradesCompleted} échanges réalisés`} />
        <Stat label={`✅ ${Math.round(user.profile.confirmationRate)}% d'échanges confirmés`} />
        {user.profile.tradesCompleted >= 10 && user.profile.ratingAverage >= 4.5 && (
          <Stat label="🏆 Membre fiable" />
        )}
      </div>

      <h2 className="mt-10 mb-4 text-lg font-semibold text-ink-900">Annonces actives</h2>
      {user.listings.length === 0 ? (
        <p className="text-sm text-ink-900/60">Aucune annonce active pour le moment.</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {user.listings.map((l) => (
            <Link key={l.id} href={`/listings/${l.id}`} className="overflow-hidden rounded-xl2 border border-ink-900/5 bg-white shadow-sm">
              <div className="aspect-square bg-ink-900/5">
                {l.images[0] && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={l.images[0].url} alt={l.title} className="h-full w-full object-cover" />
                )}
              </div>
              <div className="p-3">
                <h3 className="line-clamp-1 text-sm font-semibold text-ink-900">{l.title}</h3>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function Stat({ label, sub }: { label: string; sub?: string }) {
  return (
    <div className="rounded-full bg-ink-900/5 px-4 py-2">
      <span className="font-medium text-ink-900">{label}</span>
      {sub && <span className="ml-1 text-ink-900/50">· {sub}</span>}
    </div>
  );
}
