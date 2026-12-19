import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { reportSchema } from "@/lib/validations";
import { requireSessionUser, requireAdminOrModerator, isAuthzError } from "@/lib/authorization";
import { checkRateLimit, clientIp, RATE_LIMITS } from "@/lib/rate-limit";

const HIGH_PRIORITY_REASONS = ["ARNAQUE", "HARCELEMENT", "OBJET_INTERDIT"];

// §22/§28 : limiter le débit de signalements pour empêcher le spam de signalements
// (un signalement ne doit jamais, à lui seul, sanctionner automatiquement un utilisateur —
// voir la route d'administration qui traite chaque signalement au cas par cas).
export async function POST(req: NextRequest) {
  const auth = await requireSessionUser();
  if (isAuthzError(auth)) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(`report:${auth.userId}:${clientIp(req)}`, RATE_LIMITS.report.limit, RATE_LIMITS.report.windowMs);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Trop de signalements envoyés récemment." }, { status: 429 });
  }

  const body = await req.json();
  const parsed = reportSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const report = await prisma.report.create({
    data: {
      authorId: auth.userId,
      targetUserId: parsed.data.targetUserId,
      listingId: parsed.data.listingId,
      reason: parsed.data.reason,
      details: parsed.data.details,
      priority: HIGH_PRIORITY_REASONS.includes(parsed.data.reason) ? "HIGH" : "MEDIUM"
    }
  });

  return NextResponse.json(report, { status: 201 });
}

// GET /api/reports — réservé aux modérateurs/admins (§23, §25, §24)
export async function GET() {
  const admin = await requireAdminOrModerator();
  if (isAuthzError(admin)) return NextResponse.json({ error: admin.error }, { status: admin.status });

  const reports = await prisma.report.findMany({
    orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
    include: {
      author: { include: { profile: true } },
      targetUser: { include: { profile: true } },
      listing: true
    }
  });

  return NextResponse.json(reports);
}
