import Link from "next/link";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function ListingsPage({
  searchParams
}: {
  searchParams: { q?: string; categoryId?: string };
}) {
  const where: any = { status: "ACTIVE", isPublic: true };
  if (searchParams.categoryId) where.categoryId = searchParams.categoryId;
  if (searchParams.q) {
    where.OR = [
      { title: { contains: searchParams.q, mode: "insensitive" } },
      { description: { contains: searchParams.q, mode: "insensitive" } }
    ];
  }

  const [listings, categories] = await Promise.all([
    prisma.listing.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 48,
      include: { images: { orderBy: { position: "asc" }, take: 1 }, boosts: { where: { status: "ACTIVE" } } }
    }),
    prisma.category.findMany({ orderBy: { name: "asc" } })
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <form className="mb-6 flex flex-col gap-3 sm:flex-row">
        <input
          name="q"
          defaultValue={searchParams.q}
          placeholder="Rechercher un objet (ex. Nintendo Switch)"
          className="input flex-1"
        />
        <select name="categoryId" defaultValue={searchParams.categoryId ?? ""} className="input sm:w-56">
          <option value="">Toutes les catégories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <button className="rounded-full bg-trok-600 px-6 py-2 text-sm font-semibold text-white hover:bg-trok-700">
          Rechercher
        </button>
      </form>

      {listings.length === 0 ? (
        <p className="py-16 text-center text-ink-900/60">Aucune annonce ne correspond à votre recherche pour le moment.</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {listings.map((l) => (
            <Link
              key={l.id}
              href={`/listings/${l.id}`}
              className="group overflow-hidden rounded-xl2 border border-ink-900/5 bg-white shadow-sm transition hover:shadow-md"
            >
              <div className="relative aspect-square bg-ink-900/5">
                {l.images[0] && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={l.images[0].url} alt={l.title} className="h-full w-full object-cover" />
                )}
                {l.boosts.length > 0 && (
                  <span className="absolute left-2 top-2 rounded-full bg-trok-600 px-2 py-0.5 text-xs font-semibold text-white">
                    Boost
                  </span>
                )}
              </div>
              <div className="p-3">
                <h3 className="line-clamp-1 text-sm font-semibold text-ink-900">{l.title}</h3>
                <p className="mt-0.5 line-clamp-1 text-xs text-ink-900/60">
                  Recherché : {l.wantedTags.slice(0, 3).join(", ")}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
