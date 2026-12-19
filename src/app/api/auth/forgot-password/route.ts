import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendPasswordResetEmail } from "@/lib/email";
import { generateToken, hashToken, TOKEN_EXPIRY_MS } from "@/lib/tokens";
import { checkRateLimit, clientIp, RATE_LIMITS } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  const { email } = await req.json();
  if (!email || typeof email !== "string") {
    return NextResponse.json({ error: "Email requis." }, { status: 400 });
  }
  const normalizedEmail = email.toLowerCase();

  const rl = checkRateLimit(
    `forgot-password:${normalizedEmail}:${clientIp(req)}`,
    RATE_LIMITS.forgotPassword.limit,
    RATE_LIMITS.forgotPassword.windowMs
  );
  if (!rl.allowed) {
    return NextResponse.json({ error: "Trop de demandes. Réessayez plus tard." }, { status: 429 });
  }

  const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });

  if (user) {
    const token = generateToken();
    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + TOKEN_EXPIRY_MS.passwordReset)
      }
    });
    await sendPasswordResetEmail({ to: normalizedEmail, token });
  }

  // §11 : ne jamais révéler si une adresse email existe ou non dans le système — la réponse
  // est identique, que le compte existe ou pas.
  return NextResponse.json({
    ok: true,
    message: "Si un compte existe avec cet email, un lien de réinitialisation vient d'être envoyé."
  });
}
