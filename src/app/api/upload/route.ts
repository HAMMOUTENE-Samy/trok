import { NextRequest, NextResponse } from "next/server";
import { uploadListingImage, StorageNotConfiguredError, InvalidImageError } from "@/lib/storage";
import { requireSessionUser, isAuthzError } from "@/lib/authorization";
import { checkRateLimit, clientIp, RATE_LIMITS } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  const auth = await requireSessionUser();
  if (isAuthzError(auth)) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(`upload:${auth.userId}:${clientIp(req)}`, RATE_LIMITS.upload.limit, RATE_LIMITS.upload.windowMs);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Trop d'uploads récents. Réessayez plus tard." }, { status: 429 });
  }

  const formData = await req.formData();
  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Aucun fichier reçu." }, { status: 400 });
  }

  try {
    const url = await uploadListingImage(file);
    return NextResponse.json({ url }, { status: 201 });
  } catch (err) {
    if (err instanceof StorageNotConfiguredError) {
      return NextResponse.json(
        {
          error: "Image storage configuration required",
          details: "Configurez BLOB_READ_WRITE_TOKEN (Vercel Blob) dans votre .env pour activer l'upload d'images."
        },
        { status: 501 }
      );
    }
    if (err instanceof InvalidImageError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error(err);
    return NextResponse.json({ error: "Échec de l'upload de l'image." }, { status: 500 });
  }
}
