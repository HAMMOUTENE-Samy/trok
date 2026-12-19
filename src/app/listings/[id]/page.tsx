import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import ProposeTradeButton from "@/components/ProposeTradeButton";
import ReportButton from "@/components/ReportButton";
import FavoriteButton from "@/components/FavoriteButton";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const listing = await prisma.listing.findUnique({
    where: { id: params.id },
    include: { images: { take: 1, orderBy: { position: "asc" } } }
  });
  if (!listing || listing.status === "HIDDEN" || !listing.isPublic) {
    return { title: "Annonce introuvable" };
  }
  const description = listing.description.slice(0, 155);
  return {
    title: listing.title,
    description,
    openGraph: {
      title: listing.title,
      description,
      images: listing.images[0] ? [listing.images[0].url] : undefined
    }
  };
}

export default async function ListingDetailPage({ params }: { params: { id: string } }) {
  const listing = await prisma.listing.findUnique({
    where: { id: params.id },
    include: {
      images: { orderBy: { position: "asc" } },
      category: true,
      owner: { include: { profile: true } }
    }
  });

  if (!listing || listing.status === "HIDDEN") notFound();


  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="grid gap-8 md:grid-cols-2">
        <div>
          <div className="aspect-square overflow-hidden rounded-xl2 bg-ink-900/5">
            {listing.images[0] && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={listing.images[0].url} alt={listing.title} className="h-full w-full object-cover" />
            )}
          </div>
          {listing.images.length > 1 && (
            <div className="mt-2 grid grid-cols-4 gap-2">
              {listing.images.slice(1).map((img) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={img.id} src={img.url} alt="" className="aspect-square rounded-lg object-cover" />
              ))}
            </div>
          )}
        </div>

        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-trok-700">{listing.category.name}</p>
          <h1 className="mt-1 text-2xl font-bold text-ink-900">{listing.title}</h1>
          <p className="mt-1 text-sm text-ink-900/60">{listing.locationLabel} · {conditionLabel(listing.condition)}</p>

          <p className="mt-4 whitespace-pre-wrap text-sm text-ink-900/80">{listing.description}</p>

          <div className="mt-4">
            <p className="text-sm font-semibold text-ink-900">Recherché en échange :</p>
            <div className="mt-1 flex flex-wrap gap-2">
              {listing.wantedTags.map((tag) => (
                <span key={tag} className="rounded-full bg-trok-50 px-3 py-1 text-xs font-medium text-trok-700">
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-6 rounded-xl2 border border-ink-900/10 p-4">
            <p className="font-semibold text-ink-900">{listing.owner.profile?.displayName}</p>
            <p className="text-sm text-ink-900/60">
              ⭐ {listing.owner.profile?.ratingAverage.toFixed(1) ?? "—"}/5 · 🤝{" "}
              {listing.owner.profile?.tradesCompleted ?? 0} échanges réalisés
            </p>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <ProposeTradeButton targetListingId={listing.id} />
            <FavoriteButton listingId={listing.id} />
            <ReportButton listingId={listing.id} />
          </div>
        </div>
      </div>
    </div>
  );
}

function conditionLabel(c: string) {
  const map: Record<string, string> = {
    NEUF: "Neuf",
    TRES_BON_ETAT: "Très bon état",
    BON_ETAT: "Bon état",
    ETAT_CORRECT: "État correct",
    POUR_PIECES: "Pour pièces"
  };
  return map[c] ?? c;
}
