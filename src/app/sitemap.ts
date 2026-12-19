import { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: appUrl, changeFrequency: "daily", priority: 1 },
    { url: `${appUrl}/listings`, changeFrequency: "hourly", priority: 0.9 },
    { url: `${appUrl}/legal/terms`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${appUrl}/legal/privacy`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${appUrl}/security`, changeFrequency: "yearly", priority: 0.2 }
  ];

  // Seules les annonces publiques et actives sont indexables (§11 de la spec produit).
  const listings = await prisma.listing.findMany({
    where: { status: "ACTIVE", isPublic: true },
    select: { id: true, updatedAt: true },
    take: 5000
  });

  const listingRoutes: MetadataRoute.Sitemap = listings.map((l) => ({
    url: `${appUrl}/listings/${l.id}`,
    lastModified: l.updatedAt,
    changeFrequency: "daily",
    priority: 0.6
  }));

  return [...staticRoutes, ...listingRoutes];
}
