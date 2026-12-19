import { NextRequest, NextResponse } from "next/server";
import { hash } from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validations";
import { sendVerificationEmail } from "@/lib/email";
import { generateToken, hashToken, TOKEN_EXPIRY_MS } from "@/lib/tokens";
import { checkRateLimit, clientIp, RATE_LIMITS } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(`register:${clientIp(req)}`, RATE_LIMITS.register.limit, RATE_LIMITS.register.windowMs);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Trop de tentatives d'inscription. Réessayez plus tard." }, { status: 429 });
  }

  const body = await req.json();
  const parsed = registerSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { displayName, email, password, locationLabel } = parsed.data;
  const normalizedEmail = email.toLowerCase();

  const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  if (existing) {
    // Volontairement le même message que pour un succès partiel ne serait pas idéal ici :
    // contrairement au reset password (§11), la création de compte doit informer l'utilisateur
    // clairement pour qu'il utilise "connexion" plutôt que de recréer un compte par erreur.
    return NextResponse.json({ error: "Un compte existe déjà avec cet email." }, { status: 409 });
  }

  const passwordHash = await hash(password, 12);

  const user = await prisma.user.create({
    data: {
      email: normalizedEmail,
      passwordHash,
      profile: { create: { displayName, locationLabel } }
    }
  });

  // §10 : le token en clair n'est envoyé qu'une fois par email ; seul son hash est stocké.
  const token = generateToken();
  await prisma.emailVerificationToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + TOKEN_EXPIRY_MS.emailVerification)
    }
  });

  await sendVerificationEmail({ to: normalizedEmail, token });

  return NextResponse.json({ id: user.id, email: user.email }, { status: 201 });
}
