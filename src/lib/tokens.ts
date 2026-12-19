import { randomBytes, createHash } from "crypto";

// §10/§11 : les tokens de vérification email et de reset mot de passe ne sont jamais
// stockés en clair. On génère un token aléatoire renvoyé une seule fois (dans l'email), et
// seul son hash SHA-256 est persisté en base. La vérification re-hache le token reçu et le
// compare au hash stocké — un accès en lecture à la base ne suffit donc pas à usurper un lien.

export function generateToken(): string {
  return randomBytes(32).toString("hex");
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export const TOKEN_EXPIRY_MS = {
  emailVerification: 24 * 60 * 60 * 1000, // 24h
  passwordReset: 60 * 60 * 1000 // 1h
};
