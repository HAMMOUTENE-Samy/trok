import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import { prisma } from "@/lib/prisma";

// NOTE : la connexion Google/Apple est prévue en architecture (§ "Authentification") mais
// non activée par défaut. Pour l'ajouter plus tard, il suffit d'ajouter un provider ici
// (ex. GoogleProvider) sans toucher au reste du système d'auth.

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login"
  },
  providers: [
    CredentialsProvider({
      name: "Email et mot de passe",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Mot de passe", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const user = await prisma.user.findUnique({
          where: { email: credentials.email.toLowerCase() },
          include: { profile: true }
        });

        if (!user) return null;
        if (user.bannedAt) throw new Error("Ce compte a été suspendu définitivement.");
        if (user.suspendedAt) throw new Error("Ce compte est temporairement suspendu.");

        const isValid = await compare(credentials.password, user.passwordHash);
        if (!isValid) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.profile?.displayName ?? "Utilisateur",
          role: user.role,
          emailVerified: !!user.emailVerifiedAt
        } as any;
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = (user as any).id;
        token.role = (user as any).role;
        token.emailVerified = (user as any).emailVerified;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.id;
        (session.user as any).role = token.role;
        (session.user as any).emailVerified = token.emailVerified;
      }
      return session;
    }
  },
  secret: process.env.NEXTAUTH_SECRET
};
