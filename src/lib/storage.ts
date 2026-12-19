import sharp from "sharp";

// Correction critique §9 : une seule solution de stockage pour la V1 (Vercel Blob), plutôt
// que deux intégrations partiellement redondantes. Si vous préférez S3/R2 plus tard, cette
// fonction est le seul endroit à adapter — le reste de l'application ne connaît que
// `uploadListingImage()`.

export class StorageNotConfiguredError extends Error {
  constructor() {
    super("Image storage configuration required");
    this.name = "StorageNotConfiguredError";
  }
}

export class InvalidImageError extends Error {}

const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"]);
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 Mo
const MAX_DIMENSION = 6000; // garde-fou contre les "image bombs" (images énormes en pixels)

/**
 * Valide puis compresse/redimensionne une image (§3, §9). On ne fait JAMAIS confiance
 * uniquement à l'extension du fichier ou au `Content-Type` déclaré par le navigateur :
 * `sharp.metadata()` lit les octets réels du fichier pour confirmer qu'il s'agit bien
 * d'une image décodable, avant toute autre opération.
 */
async function validateAndProcessImage(file: File): Promise<Buffer> {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new InvalidImageError("Format d'image non supporté (JPEG, PNG, WebP ou HEIC uniquement).");
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new InvalidImageError("Image trop volumineuse (10 Mo maximum).");
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  let metadata;
  try {
    metadata = await sharp(buffer).metadata();
  } catch {
    // Le fichier ne peut pas être décodé comme une image réelle, quelle que soit son
    // extension ou son Content-Type déclaré — on bloque (§9 : "ne jamais faire confiance
    // uniquement à l'extension" / "bloquer les fichiers dangereux").
    throw new InvalidImageError("Le fichier envoyé n'est pas une image valide.");
  }
  if (!metadata.width || !metadata.height) {
    throw new InvalidImageError("Impossible de lire les dimensions de l'image.");
  }
  if (metadata.width > MAX_DIMENSION || metadata.height > MAX_DIMENSION) {
    throw new InvalidImageError("Les dimensions de l'image sont trop grandes.");
  }

  return sharp(buffer)
    .rotate() // corrige automatiquement l'orientation EXIF
    .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 82 })
    .toBuffer();
}

export async function uploadListingImage(file: File): Promise<string> {
  const processed = await validateAndProcessImage(file);
  const filename = `listings/${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`;

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    throw new StorageNotConfiguredError();
  }

  const { put } = await import("@vercel/blob");
  const blob = await put(filename, processed, {
    access: "public",
    token: process.env.BLOB_READ_WRITE_TOKEN,
    contentType: "image/jpeg"
  });
  return blob.url;
}

/** Supprime une image du stockage (ex. quand l'utilisateur retire une photo d'une annonce). */
export async function deleteListingImage(url: string): Promise<void> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    throw new StorageNotConfiguredError();
  }
  const { del } = await import("@vercel/blob");
  await del(url, { token: process.env.BLOB_READ_WRITE_TOKEN });
}
