// Update an item: mark sold/active, edit fields, or attach a photo to an item that needs one.
import { NextResponse } from "next/server";
import { getLibrary, saveLibrary } from "@/lib/store";
import { identify, cutout } from "@/lib/catalog";

export const maxDuration = 300;

export async function PATCH(req, { params }) {
  const { id } = await params;
  const body = await req.json();
  const lib = await getLibrary();
  const i = lib.findIndex((x) => x.id === id);
  if (i < 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
  let item = { ...lib[i] };

  if (body.photoUrl) {
    const meta = await identify(body.photoUrl, `${item.brand || ""} ${item.name}`.trim());
    let image = body.photoUrl;
    try { image = await cutout(body.photoUrl, item.name); } catch (e) { console.error(e); }
    item = { ...item, part: meta.part, color: meta.color, palette: meta.palette, tags: meta.tags, warmth: meta.warmth, image, thumbnail: image, sourcePhoto: body.photoUrl, status: "active" };
  }
  for (const k of ["status", "name", "brand", "part", "size", "reviewSold", "photoCheck"]) if (k in body) item[k] = body[k];
  if (body.status === "sold") item.soldAt = new Date().toISOString();

  lib[i] = item;
  await saveLibrary(lib);
  return NextResponse.json(item);
}
