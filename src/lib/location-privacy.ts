// Correction critique §15 : les coordonnées exactes (latitude/longitude) ne doivent JAMAIS
// être exposées dans une réponse API publique. Le backend les conserve pour le calcul de
// distance et le matching, mais toute réponse destinée au frontend passe par ces fonctions
// qui les retirent et les remplacent par une indication approximative.

export function approximateDistanceLabel(km: number | null): string | null {
  if (km == null) return null;
  if (km < 1) return "À moins d'1 km";
  if (km < 5) return "À environ 5 km";
  if (km < 20) return "À environ 20 km";
  if (km < 50) return "À environ 50 km";
  return "À plus de 50 km";
}

/**
 * Retire latitude/longitude d'un objet Listing (ou Profile) avant de le renvoyer dans une
 * réponse API. À utiliser systématiquement sur toute route publique.
 */
export function redactListingLocation<T extends { latitude?: number | null; longitude?: number | null }>(
  listing: T
): Omit<T, "latitude" | "longitude"> {
  const { latitude, longitude, ...rest } = listing;
  return rest;
}

export function redactProfileLocation<T extends { latitude?: number | null; longitude?: number | null }>(
  profile: T
): Omit<T, "latitude" | "longitude"> {
  const { latitude, longitude, ...rest } = profile;
  return rest;
}
