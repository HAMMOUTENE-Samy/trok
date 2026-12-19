import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSessionUser, requireListingOwner, isAuthzError } from "@/lib/authorization";
import { redactListingLocation } from "@/lib/location-privacy";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const listing = await prisma.listing.findUnique({
    where: { id: params.id },
    include: {
      images: { orderBy: { position: "asc" } },
      category: true,
      owner: { include: { profile: true } },
      boosts: { where: { status: "ACTIVE", endsAt: { gt: new Date() } } }
    }
  });

  if (!listing || listing.status === "HIDDEN") {
    return NextResponse.json({ error: "Annonce introuvable." }, { status: 404 });
  }

  // §15 : ne jamais exposer les coordonnées exactes de l'annonce ni celles du profil propriétaire.
  const { latitude, longitude, owner, ...rest } = listing;
  const safeOwner = owner?.profile
    ? { ...owner, profile: (({ latitude: _lat, longitude: _lng, ...p }) => p)(owner.profile) }
    : owner;

  return NextResponse.json({ ...rest, owner: safeOwner });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireSessionUser();
  if (isAuthzError(auth)) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const ownerCheck = await requireListingOwner(params.id, auth.userId);
  if (isAuthzError(ownerCheck)) return NextResponse.json({ error: ownerCheck.error }, { status: ownerCheck.status });
  const listing = ownerCheck;

  const body = await req.json();
  // Correction critique n°6 : un utilisateur ne peut jamais remettre une annonce à ACTIVE
  // depuis IN_TRADE/TRADED directement — seul le flux d'échange (release automatique) ou
  // l'administration peuvent le faire. Depuis cette route, seul l'archivage est permis, et
  // la réactivation n'est permise que depuis un état ARCHIVED.
  const allowedTransitions: Record<string, string[]> = {
    ACTIVE: ["ARCHIVED"],
    ARCHIVED: ["ACTIVE"]
  };
  if (body.status) {
    const allowed = allowedTransitions[listing.status] ?? [];
    if (!allowed.includes(body.status)) {
      return NextResponse.json(
        { error: `Impossible de passer une annonce de "${listing.status}" à "${body.status}".` },
        { status: 409 }
      );
    }
  }

  const updated = await prisma.listing.update({
    where: { id: params.id },
    data: {
      title: body.title,
      description: body.description,
      status: body.status,
      archivedAt: body.status === "ARCHIVED" ? new Date() : listing.archivedAt
    }
  });

  return NextResponse.json(redactListingLocation(updated));
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireSessionUser();
  if (isAuthzError(auth)) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const ownerCheck = await requireListingOwner(params.id, auth.userId);
  if (isAuthzError(ownerCheck)) return NextResponse.json({ error: ownerCheck.error }, { status: ownerCheck.status });

  if (ownerCheck.status === "IN_TRADE") {
    return NextResponse.json(
      { error: "Cette annonce est engagée dans un échange en cours et ne peut pas être archivée." },
      { status: 409 }
    );
  }

  await prisma.listing.update({
    where: { id: params.id },
    data: { status: "ARCHIVED", archivedAt: new Date() }
  });

  return NextResponse.json({ ok: true });
}
