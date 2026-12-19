import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  const userId = (session.user as any).id as string;

  const listings = await prisma.listing.findMany({
    where: { ownerId: userId, status: "ACTIVE" },
    orderBy: { createdAt: "desc" },
    include: { images: { take: 1, orderBy: { position: "asc" } } }
  });

  return NextResponse.json(listings);
}
