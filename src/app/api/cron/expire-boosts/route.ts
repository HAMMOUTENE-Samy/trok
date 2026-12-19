import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// §14 : "après expiration, elle redevient normale automatiquement". Comme Trok n'exécute
// pas de process en tâche de fond en permanence (déploiement serverless), cette route est
// prévue pour être appelée périodiquement par un scheduler externe. Vercel Cron (voir
// vercel.json) déclenche une requête GET avec l'en-tête "Authorization: Bearer <CRON_SECRET>"
// lorsque la variable d'environnement CRON_SECRET est définie sur le projet — voir
// https://vercel.com/docs/cron-jobs/manage-cron-jobs#securing-cron-jobs pour la référence
// officielle. POST reste disponible pour un déclenchement manuel ou un autre scheduler,
// avec l'en-tête "x-cron-secret" en alternative.
//
// Toutes les lectures publiques (recherche, détail d'annonce) filtrent déjà sur
// `endsAt > now`, donc un boost expiré cesse d'avoir un effet visible immédiatement même
// avant l'exécution de ce nettoyage — cette route ne fait que garder la donnée cohérente.
function isAuthorized(req: NextRequest): boolean {
  if (!process.env.CRON_SECRET) return false;
  const bearer = req.headers.get("authorization");
  if (bearer === `Bearer ${process.env.CRON_SECRET}`) return true;
  const custom = req.headers.get("x-cron-secret");
  return custom === process.env.CRON_SECRET;
}

async function expireBoosts() {
  const result = await prisma.boost.updateMany({
    where: { status: "ACTIVE", endsAt: { lt: new Date() } },
    data: { status: "EXPIRED" }
  });
  return result.count;
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) return NextResponse.json({ error: "Action non autorisée." }, { status: 403 });
  const expired = await expireBoosts();
  return NextResponse.json({ expired });
}

export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) return NextResponse.json({ error: "Action non autorisée." }, { status: 403 });
  const expired = await expireBoosts();
  return NextResponse.json({ expired });
}
