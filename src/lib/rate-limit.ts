// Rate limiting minimal, sans dépendance externe, pour protéger les endpoints sensibles
// (§28). LIMITE CONNUE : ce compteur vit en mémoire du process Node. Sur un déploiement
// multi-instance (ex. plusieurs fonctions serverless Vercel), chaque instance a son propre
// compteur — la limite réelle globale peut donc être dépassée d'un facteur "nombre
// d'instances actives". Pour une garantie stricte en production à forte échelle, remplacez
// ce module par un rate limiter partagé (ex. Upstash Redis + @upstash/ratelimit), en gardant
// la même signature `checkRateLimit()` pour ne pas toucher les routes qui l'appellent.

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

// Nettoyage périodique pour éviter une fuite mémoire sur un process long-lived.
setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt < now) buckets.delete(key);
  }
}, 60_000).unref?.();

export function checkRateLimit(key: string, limit: number, windowMs: number): { allowed: boolean; retryAfterMs: number } {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterMs: 0 };
  }

  if (bucket.count >= limit) {
    return { allowed: false, retryAfterMs: bucket.resetAt - now };
  }

  bucket.count += 1;
  return { allowed: true, retryAfterMs: 0 };
}

export function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() ?? "unknown";
}

// Limites par défaut réutilisées dans les routes (§28).
export const RATE_LIMITS = {
  login: { limit: 10, windowMs: 15 * 60_000 },
  register: { limit: 5, windowMs: 60 * 60_000 },
  forgotPassword: { limit: 5, windowMs: 60 * 60_000 },
  resendVerification: { limit: 3, windowMs: 15 * 60_000 },
  createListing: { limit: 10, windowMs: 60 * 60_000 },
  createTrade: { limit: 30, windowMs: 60 * 60_000 },
  message: { limit: 20, windowMs: 60_000 },
  report: { limit: 10, windowMs: 60 * 60_000 },
  upload: { limit: 30, windowMs: 60 * 60_000 },
  favorite: { limit: 60, windowMs: 60 * 60_000 },
  checkout: { limit: 10, windowMs: 60 * 60_000 }
} as const;
