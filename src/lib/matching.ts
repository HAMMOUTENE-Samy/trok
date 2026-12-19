import { Listing } from "@prisma/client";

// Système de matching V1 : scoring basé sur des règles fiables et explicables.
// L'architecture est volontairement isolée dans cette fonction pure pour pouvoir,
// plus tard, la remplacer par un modèle IA sans toucher au reste de l'application
// (voir §16 : "conçu de manière à pouvoir être amélioré avec de l'IA plus tard").

interface MatchInput {
  myListing: Listing; // ce que je propose
  theirListing: Listing; // ce qu'ils proposent
}

const norm = (s: string) => s.trim().toLowerCase();

function tagOverlapScore(wantedTags: string[], candidateText: string): number {
  if (wantedTags.length === 0) return 0;
  const hay = norm(candidateText);
  const hits = wantedTags.filter((t) => hay.includes(norm(t))).length;
  return hits / wantedTags.length;
}

function distanceScore(a: Listing, b: Listing): number {
  if (a.latitude == null || a.longitude == null || b.latitude == null || b.longitude == null) {
    return 0.5; // score neutre si la position n'est pas connue
  }
  const R = 6371;
  const dLat = ((b.latitude - a.latitude) * Math.PI) / 180;
  const dLon = ((b.longitude - a.longitude) * Math.PI) / 180;
  const lat1 = (a.latitude * Math.PI) / 180;
  const lat2 = (b.latitude * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  const distanceKm = 2 * R * Math.asin(Math.sqrt(h));

  if (distanceKm <= 5) return 1;
  if (distanceKm <= 20) return 0.75;
  if (distanceKm <= 50) return 0.4;
  return 0.15;
}

/**
 * Calcule un score de compatibilité (0 à 100) entre deux annonces qui pourraient
 * s'échanger : "myListing" est ce que je propose, "theirListing" est ce qu'ils proposent.
 * Un bon match veut dire : leurs "wantedTags" correspondent à mon annonce ET
 * mes "wantedTags" correspondent à leur annonce.
 */
export function computeMatchScore({ myListing, theirListing }: MatchInput): number {
  const myListingText = `${myListing.title} ${myListing.brand ?? ""} ${myListing.model ?? ""} ${myListing.categoryId}`;
  const theirListingText = `${theirListing.title} ${theirListing.brand ?? ""} ${theirListing.model ?? ""} ${theirListing.categoryId}`;

  const theyWantMine = tagOverlapScore(theirListing.wantedTags, myListingText);
  const iWantTheirs = tagOverlapScore(myListing.wantedTags, theirListingText);
  const sameCategoryBonus = myListing.categoryId === theirListing.categoryId ? 0.1 : 0;
  const proximity = distanceScore(myListing, theirListing);

  const raw =
    theyWantMine * 0.4 + iWantTheirs * 0.4 + proximity * 0.15 + sameCategoryBonus;

  return Math.round(Math.min(1, raw) * 100);
}
