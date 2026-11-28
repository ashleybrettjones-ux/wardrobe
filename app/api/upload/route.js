// Server-side image upload (used by the importer and photo capture). Files are
// resized/converted to WebP in the browser first, so they stay well under 4.5MB.
import { NextResponse } from "next/server";
import { putImage } from "@/lib/store";
export async function POST(req) {
  const form = await req.formData();
  const file = form.get("file");
  const name = (form.get("name") || "upload").toString().replace(/[^a-z0-9._-]/gi, "-");
  if (!file) return NextResponse.json({ error: "No file" }, { status: 400 });
  const url = await putImage(name, Buffer.from(await file.arrayBuffer()), file.type || "image/webp");
  return NextResponse.json({ url });
}
