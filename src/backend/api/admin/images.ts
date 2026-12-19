import { NextResponse } from "next/server";
import { adminApiGuard } from "@/backend/auth/admin";
import { rateLimit } from "@/backend/security/rate-limit";
import { ImageError, storeImage } from "@/backend/services/images";
import { imageSet } from "@/shared/images";

// Upload a picture (admin only). Returns its id and addresses; the product form then saves the id with the product.
export async function POST(req: Request) {
  const g = await adminApiGuard({ permission: "products.edit" });
  if (g instanceof NextResponse) return g;
  if (!rateLimit(`upload:${g.user.id}`, 30, 60_000)) return NextResponse.json({ error: "Too many uploads. Please wait a moment." }, { status: 429 });
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Please choose a picture." }, { status: 400 });
  try {
    const id = await storeImage(Buffer.from(await file.arrayBuffer()));
    return NextResponse.json({ ok: true, id, images: imageSet(id) });
  } catch (e) {
    if (e instanceof ImageError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error(JSON.stringify({ level: "error", msg: "image upload failed", err: e instanceof Error ? e.message : String(e) }));
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
