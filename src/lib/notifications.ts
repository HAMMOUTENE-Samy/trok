import { prisma } from "@/lib/prisma";
import { NotificationType } from "@prisma/client";
import { sendTradeNotificationEmail } from "@/lib/email";

const LABELS: Record<NotificationType, string> = {
  NEW_PROPOSAL: "Vous avez reçu une nouvelle proposition d'échange.",
  COUNTER_PROPOSAL: "Vous avez reçu une contre-proposition.",
  PROPOSAL_ACCEPTED: "Votre proposition d'échange a été acceptée.",
  PROPOSAL_DECLINED: "Votre proposition d'échange a été refusée.",
  NEW_MESSAGE: "Vous avez reçu un nouveau message.",
  MATCH_FOUND: "Un objet correspond à ce que vous recherchez.",
  MEETING_REMINDER: "Rappel : un rendez-vous d'échange approche.",
  TRADE_COMPLETED: "Un échange a été confirmé comme terminé.",
  NEW_REVIEW: "Vous avez reçu un nouvel avis.",
  LISTING_EXPIRING: "Une de vos annonces va bientôt expirer.",
  SUBSCRIPTION_UPDATE: "Mise à jour de votre abonnement.",
  PAYMENT_UPDATE: "Mise à jour concernant un paiement."
};

export async function createNotification({
  userId,
  type,
  payload
}: {
  userId: string;
  type: NotificationType;
  payload: Record<string, unknown>;
}) {
  await prisma.notification.create({ data: { userId, type, payload } });

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (user) {
    // Best effort : si aucun service email n'est configuré, sendTradeNotificationEmail
    // le journalise et ne bloque jamais le flux applicatif.
    await sendTradeNotificationEmail({
      to: user.email,
      subject: "Trok — nouvelle activité sur votre compte",
      message: LABELS[type]
    });
  }
}
