import { Resend } from "resend";

// Comme pour Stripe : si aucune clé d'email transactionnel n'est configurée, Trok ne
// prétend jamais qu'un email a été envoyé. Il journalise clairement l'absence de
// configuration côté serveur (console) pour que l'équipe le voie en développement,
// et renvoie un statut explicite pour que l'appelant puisse informer l'utilisateur.

function getClient(): Resend | null {
  if (!process.env.RESEND_API_KEY) return null;
  return new Resend(process.env.RESEND_API_KEY);
}

const FROM = process.env.EMAIL_FROM ?? "Trok <no-reply@trok.app>";

async function send(to: string, subject: string, html: string) {
  const client = getClient();
  if (!client) {
    console.warn(`[email] RESEND_API_KEY manquant — email "${subject}" non envoyé à ${to}.`);
    return { sent: false, reason: "EMAIL_NOT_CONFIGURED" as const };
  }
  await client.emails.send({ from: FROM, to, subject, html });
  return { sent: true as const };
}

export function sendVerificationEmail({ to, token }: { to: string; token: string }) {
  const url = `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/verify-email?token=${token}`;
  return send(
    to,
    "Vérifiez votre adresse email — Trok",
    `<p>Bienvenue sur Trok 👋</p><p>Cliquez sur ce lien pour vérifier votre email : <a href="${url}">${url}</a></p>`
  );
}

export function sendPasswordResetEmail({ to, token }: { to: string; token: string }) {
  const url = `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/reset-password?token=${token}`;
  return send(
    to,
    "Réinitialisation de votre mot de passe — Trok",
    `<p>Cliquez sur ce lien pour choisir un nouveau mot de passe : <a href="${url}">${url}</a></p>`
  );
}

export function sendTradeNotificationEmail({
  to,
  subject,
  message
}: {
  to: string;
  subject: string;
  message: string;
}) {
  return send(to, subject, `<p>${message}</p>`);
}
