// Add a new item from a photo: Claude identifies it, the image model makes a clean cutout.
import { NextResponse } from "next/server";
import { getLibrary, saveLibrary } from "@/lib/store";
import { identify, cutout } from "@/lib/catalog";

export const maxDuration = 300;

export async function POST(req) {
  const { photoUrl, hint, makeCutout = true } = await req.json();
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
    source: "photo",
    addedAt: new Date().toISOString(),
    wornCount: 0,
  };
  const lib = await getLibrary();
  lib.unshift(item);
  await saveLibrary(lib);
  return NextResponse.json(item);
}
