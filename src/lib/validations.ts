import { z } from "zod";

export const registerSchema = z.object({
  displayName: z.string().min(2, "2 caractères minimum").max(40),
  email: z.string().email("Email invalide"),
  password: z.string().min(8, "8 caractères minimum"),
  confirmPassword: z.string(),
  locationLabel: z.string().min(2).max(80),
  acceptedTerms: z.literal(true, {
    errorMap: () => ({ message: "Vous devez accepter les conditions d'utilisation" })
  })
}).refine((data) => data.password === data.confirmPassword, {
  message: "Les mots de passe ne correspondent pas",
  path: ["confirmPassword"]
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1, "Mot de passe requis")
});

export const listingSchema = z.object({
  title: z.string().min(3).max(100),
  description: z.string().min(10).max(3000),
  categoryId: z.string().cuid(),
  brand: z.string().max(60).optional(),
  model: z.string().max(60).optional(),
  condition: z.enum(["NEUF", "TRES_BON_ETAT", "BON_ETAT", "ETAT_CORRECT", "POUR_PIECES"]),
  wantedTags: z.array(z.string().min(1).max(40)).min(1, "Indiquez au moins un objet recherché"),
  locationLabel: z.string().min(2).max(80),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  images: z.array(z.string().url()).min(1, "Ajoutez au moins une photo").max(8)
});

export const tradeOfferSchema = z.object({
  targetListingId: z.string().cuid(),
  givenListingIds: z.array(z.string().cuid()).min(1, "Sélectionnez au moins un objet à proposer"),
  note: z.string().max(500).optional()
});

export const messageSchema = z.object({
  content: z.string().min(1).max(2000)
});

export const reviewSchema = z.object({
  communication: z.number().int().min(1).max(5),
  punctuality: z.number().int().min(1).max(5),
  itemAccuracy: z.number().int().min(1).max(5),
  respect: z.number().int().min(1).max(5),
  comment: z.string().max(1000).optional()
});

export const reportSchema = z.object({
  targetUserId: z.string().cuid().optional(),
  listingId: z.string().cuid().optional(),
  reason: z.enum([
    "ARNAQUE",
    "FAUX_PROFIL",
    "ANNONCE_TROMPEUSE",
    "OBJET_INTERDIT",
    "COMPORTEMENT_INAPPROPRIE",
    "SPAM",
    "HARCELEMENT",
    "AUTRE"
  ]),
  details: z.string().max(1000).optional()
}).refine((data) => data.targetUserId || data.listingId, {
  message: "Un signalement doit cibler un utilisateur ou une annonce"
});
