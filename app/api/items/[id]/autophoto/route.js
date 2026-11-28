// Find an official product photo for an item (from the shop's site, or a pasted link).
import { NextResponse } from "next/server";
import { getLibrary, saveLibrary, putImage } from "@/lib/store";
import { findShopifyImage, knownLinks, knownRecolour, imageFromLink } from "@/lib/stores";
import { askJSON, imageBlock, composeImage } from "@/lib/ai";

export const maxDuration = 60;

export async function POST(req, { params }) {
  const { id } = await params;
  const { link } = await req.json().catch(() => ({}));
  const lib = await getLibrary();
  const item = lib.find((i) => i.id === id);
  if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const [base, colour] = item.name.split(" — ");
  let found = null;
  for (const candidate of link ? [link] : knownLinks(item.name)) {
    const image = await imageFromLink(candidate, colour);
    if (!image) continue;
    const ok = await fetch(image, { headers: { "user-agent": "Mozilla/5.0", range: "bytes=0-1024" } }).then((r) => r.ok).catch(() => false);
    if (ok) { found = { image, url: candidate }; break; }
  }
  if (!found) {
    try { found = await findShopifyImage(item.brand, base, colour); } catch {}
  }
  if (!found?.image) return NextResponse.json({ found: false });

  const res = await fetch(found.image, { headers: { "user-agent": "Mozilla/5.0", referer: found.url || "" } });
  if (!res.ok) return NextResponse.json({ found: false });
  const type = res.headers.get("content-type") || "image/jpeg";
  let url = await putImage(`${id}-product`, Buffer.from(await res.arrayBuffer()), type);
  const recolour = !link && knownRecolour(item.name);
  if (recolour) {
    const png = await composeImage({
      prompt: `The exact same garment in this product photo, recoloured to ${recolour}. Keep the cut, fabric texture, distressing, buttons, stitching and framing identical; plain white background.`,
      imageUrls: [url], size: "1024x1024", quality: "medium",
    });
    url = await putImage(`${id}-recoloured.png`, png, "image/png");
  }

  // Let Claude tag it (part, colours, warmth) now that there's a picture.
  let meta = {};
  try {
    meta = await askJSON("You catalogue menswear.", [
      imageBlock(url),
      { type: "text", text: `This should be: ${item.brand} ${item.name}. Return {"matches": true/false (is the photo plausibly this item?), "part": "upperbody"|"wholebody_up"|"lowerbody"|"shoes"|"accessories_up", "color": hex, "palette": [hex], "tags": [3-6 tags], "warmth": 1-5}` },
    ], 400);
  } catch {}
  if (meta.matches === false && !link) return NextResponse.json({ found: false, reason: "Photo didn't look like the item" });

  Object.assign(item, {
    image: url, thumbnail: url, status: "active", imageSource: link ? "link" : "store", productUrl: found.url,
    part: meta.part || item.part, color: meta.color, palette: meta.palette, tags: meta.tags, warmth: meta.warmth,
  });
  await saveLibrary(lib);
  return NextResponse.json({ found: true, item });
}
