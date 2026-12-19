import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendVerificationEmail } from "@/lib/email";
import { generateToken, hashToken, TOKEN_EXPIRY_MS } from "@/lib/tokens";
import { checkRateLimit, clientIp, RATE_LIMITS } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  const { email } = await req.json();
  if (!email || typeof email !== "string") {
    return NextResponse.json({ error: "Email requis." }, { status: 400 });
  }
  const normalizedEmail = email.toLowerCase();

  const rl = checkRateLimit(
    `resend-verif:${normalizedEmail}:${clientIp(req)}`,
    RATE_LIMITS.resendVerification.limit,
    RATE_LIMITS.resendVerification.windowMs
  );
  if (!rl.allowed) {
    return NextResponse.json({ error: "Trop de demandes. Réessayez plus tard." }, { status: 429 });
  }

  const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });

  // §11 (même principe appliqué ici) : ne jamais révéler si l'email existe ou non, ni si
  // le compte est déjà vérifié — la réponse est volontairement identique dans tous les cas.
  if (user && !user.emailVerifiedAt) {
    const token = generateToken();
    await prisma.emailVerificationToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + TOKEN_EXPIRY_MS.emailVerification)
      }
    });
    await sendVerificationEmail({ to: normalizedEmail, token });
  }

  return NextResponse.json({
    ok: true,
    message: "Si un compte existe avec cet email et n'est pas encore vérifié, un nouveau lien vient d'être envoyé."
  });
}
