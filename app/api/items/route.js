// Add a new item from a photo: Claude identifies it, the image model makes a clean cutout.
import { NextResponse } from "next/server";
import { getLibrary, saveLibrary } from "@/lib/store";
import { identify, cutout } from "@/lib/catalog";
import { imageFromLink } from "@/lib/stores";
import { putImage } from "@/lib/store";

export const maxDuration = 300;

export async function POST(req) {
  let { photoUrl, hint, makeCutout = true, link } = await req.json();
  if (link) {
    // Add from a product page: use the shop's own product photo, no cutout needed.
    const img = await imageFromLink(link.split("?")[0]);
    if (!img) return NextResponse.json({ error: "Couldn't find a product photo on that page." }, { status: 400 });
    const res = await fetch(img, { headers: { "user-agent": "Mozilla/5.0" } });
    photoUrl = await putImage("product", Buffer.from(await res.arrayBuffer()), res.headers.get("content-type") || "image/jpeg");
    hint = `product page: ${link.split("?")[0]}`;
    makeCutout = false;
  }
  const meta = await identify(photoUrl, hint);
  let image = photoUrl;
  if (makeCutout) {
    try { image = await cutout(photoUrl, meta.name); } catch (e) { console.error(e); }
  }
  const item = {
    id: `item-${crypto.randomUUID()}`,
    ...meta,
    image,
    thumbnail: image,
    sourcePhoto: photoUrl,
    status: "active",
    source: link ? "link" : "photo",
    productUrl: link ? link.split("?")[0] : undefined,
    addedAt: new Date().toISOString(),
    wornCount: 0,
  };
  const lib = await getLibrary();
  lib.unshift(item);
  await saveLibrary(lib);
  return NextResponse.json(item);
}
