// Constantes de configuration métier. Centralisées ici pour ne jamais coder en dur
// une règle business dans plusieurs endroits (voir §47 : la limite doit être vérifiable
// et modifiable à un seul endroit, appliquée uniquement côté serveur).

export const FREE_PLAN_MAX_ACTIVE_LISTINGS = 3;

export const PREMIUM_PRICE_EUR_CENTS = 1000; // 10,00 €
export const BOOST_PRICE_EUR_CENTS = 500; // 5,00 €
export const BOOST_DURATION_DAYS = 7;

// Statuts d'annonce considérés comme "actifs" pour le calcul de la limite gratuite.
// Une annonce ARCHIVED, TRADED ou HIDDEN ne compte plus (voir §47).
export const ACTIVE_LISTING_STATUSES = ["ACTIVE", "IN_TRADE"] as const;

export const DEFAULT_CATEGORIES = [
  "Électronique",
  "Téléphones",
  "Informatique",
  "Jeux vidéo",
  "Consoles",
  "Mode",
  "Chaussures",
  "Maison",
  "Meubles",
  "Livres",
  "Sports",
  "Loisirs",
  "Instruments",
  "Collection",
  "Véhicules / accessoires",
  "Autres"
];

// Mots-clés bloqués par défaut si la table ForbiddenKeyword est vide.
// En production, cette liste doit être gérée depuis l'administration, pas ici.
export const DEFAULT_FORBIDDEN_KEYWORDS = [
  "arme à feu",
  "arme de guerre",
  "munitions",
  "stupéfiants",
  "drogue",
  "explosif",
  "faux documents",
  "animal vivant protégé"
];
