import { readImage } from "@/backend/services/images";
import type { ImageSize } from "@/shared/images";

const SIZES: ImageSize[] = ["thumb", "medium", "large"];

// A picture's address never changes content (a new upload is a new id), so it can be cached for a year.
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const id = Number((await ctx.params).id);
  const s = new URL(req.url).searchParams.get("s") as ImageSize | null;
  const size: ImageSize = s && SIZES.includes(s) ? s : "large";
  if (!Number.isInteger(id) || id < 1) return new Response("Not found", { status: 404 });
  const img = await readImage(id, size);
  if (!img) return new Response("Not found", { status: 404 });
  return new Response(img.bytes as BodyInit, {
    headers: { "Content-Type": img.mime, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
  });
}
