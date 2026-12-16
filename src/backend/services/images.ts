import sharp from "sharp";
import { prisma } from "@/backend/db/client";
import type { ImageSize } from "@/shared/images";

// All picture storage lives here (D-099): today the pictures are rows in the database; to move to a file store
// later, only this file changes.

export class ImageError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

// What the file really is, from its first bytes, never from its name. SVG is refused on purpose (it can carry scripts).
function sniff(b: Buffer): "jpeg" | "png" | "webp" | null {
  if (b.length > 12 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (b.length > 12 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (b.length > 12 && b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP") return "webp";
  return null;
}

/** Checks, resizes into the three sizes, re-encodes (which also strips anything hidden in the file) and stores it. */
export async function storeImage(file: Buffer): Promise<number> {
  if (file.length === 0) throw new ImageError("Please choose a picture.");
  if (file.length > MAX_UPLOAD_BYTES) throw new ImageError("That picture is larger than 5 MB. Please choose a smaller one.");
  if (!sniff(file)) throw new ImageError("Please choose a JPEG, PNG or WebP picture.");
  try {
    const base = sharp(file, { failOn: "error", limitInputPixels: 40_000_000 }).rotate();
    const meta = await base.metadata();
    if (!meta.width || !meta.height || meta.width < 200 || meta.height < 150) throw new ImageError("That picture is too small. Please use one at least 200 pixels wide.");
    const make = (w: number, h: number) => base.clone().resize(w, h, { fit: "cover", position: "attention", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
    const [thumb, medium, large] = await Promise.all([make(160, 160), make(600, 400), make(1200, 800)]);
    const row = await prisma.productImage.create({ data: { mime: "image/webp", thumb, medium, large }, select: { id: true } });
    return row.id;
  } catch (e) {
    if (e instanceof ImageError) throw e;
    throw new ImageError("We could not read that picture. Please try a different file.");
  }
}

export async function readImage(id: number, size: ImageSize): Promise<{ mime: string; bytes: Uint8Array } | null> {
  const row = await prisma.productImage.findUnique({ where: { id }, select: { mime: true, [size]: true } as never }) as unknown as ({ mime: string } & Record<ImageSize, Uint8Array>) | null;
  return row ? { mime: row.mime, bytes: row[size] } : null;
}

export async function imageExists(id: number): Promise<boolean> {
  return (await prisma.productImage.count({ where: { id } })) > 0;
}
