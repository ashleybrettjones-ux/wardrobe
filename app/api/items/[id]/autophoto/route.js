// Find an official product photo for an item (from the shop's site, or a pasted link).
import { NextResponse } from "next/server";
import { getLibrary, saveLibrary, putImage } from "@/lib/store";
import { findShopifyImage, knownLinks, knownRecolour, imageFromLink, get } from "@/lib/stores";
import { askJSON, imageBlock, composeImage } from "@/lib/ai";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

const UA = { "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 Safari/605.1.15" };

// GET = dry run: show every source tried and what happened, without changing anything.
export async function GET(req, { params }) {
  const { id } = await params;
  const item = (await getLibrary()).find((i) => i.id === id);
  if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const [base, colour] = item.name.split(" — ");
  const log = [];
  for (const c of [...(item.productLinks || []), ...knownLinks(item.name)]) {
    const image = await imageFromLink(c, colour).catch((e) => `error: ${e.message}`);
    let status = null;
    if (image && !String(image).startsWith("error")) {
      const r = await get(image, { headers: { ...UA, referer: c } }).catch((e) => ({ status: e.name }));
      status = `${r.status} ${r.headers?.get?.("content-type") || ""}`;
    }
    log.push({ link: c, image, status });
  }
  const shop = await findShopifyImage(item.brand, base, colour).catch((e) => ({ error: e.message }));
  return NextResponse.json({ name: `${item.brand} ${item.name}`, status: item.status, log, shop });
}

export async function POST(req, ctx) {
  try { return await handle(req, ctx); }
  catch (e) { console.error(e); return NextResponse.json({ found: false, reason: `Error: ${e?.message || e}` }); }
}

async function handle(req, { params }) {
  const { id } = await params;
  const { link } = await req.json().catch(() => ({}));
  const lib = await getLibrary();
  const item = lib.find((i) => i.id === id);
  if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const [base, colour] = item.name.split(" — ");

  // Gather candidate images: pasted link, pinned links, then the shop's own search.
  const candidates = [];
  for (const c of link ? [link] : [...knownLinks(item.name), ...(item.productLinks || [])]) {
    const image = await imageFromLink(c, colour).catch(() => null);
    if (image) candidates.push({ image, url: c });
  }
  if (!link) {
    try { const f = await findShopifyImage(item.brand, base, colour); if (f?.image) candidates.push(f); } catch {}
  }
  if (!candidates.length) return NextResponse.json({ found: false, reason: (item.productLinks?.length || knownLinks(item.name).length) ? "The saved links didn't give a photo" : "No shop link for this one yet" });

  // Try each: download, store, ask Claude if it's the right item. First match wins;
  // if none match, keep the first downloadable one and flag it for a quick check.
  let chosen = null, fallback = null;
  for (const cand of candidates) {
    const res = await get(cand.image, { headers: { ...UA, referer: cand.url || "" }, timeout: 20000 }).catch(() => null);
    if (!res?.ok) continue;
    const type = res.headers.get("content-type") || "image/jpeg";
    if (!type.startsWith("image/")) continue;
    let url = await putImage(`${id}-product`, Buffer.from(await res.arrayBuffer()), type);
    const recolour = !link && knownRecolour(item.name);
    if (recolour) {
      const png = await composeImage({
        prompt: `The exact same garment in this product photo, recoloured to ${recolour}. Keep the cut, fabric texture, distressing, buttons, stitching and framing identical; plain white background.`,
        imageUrls: [url], size: "1024x1024", quality: "medium",
      });
      url = await putImage(`${id}-recoloured.png`, png, "image/png");
    }
    let meta = {};
    try {
      meta = await askJSON("You catalogue menswear.", [
        imageBlock(url),
        { type: "text", text: `This should be: ${item.brand} ${item.name}. Return {"matches": true/false (is the photo plausibly this item, allowing for a different angle or styling?), "part": "upperbody"|"wholebody_up"|"lowerbody"|"shoes"|"accessories_up", "color": hex, "palette": [hex], "tags": [3-6 tags], "warmth": 1-5}` },
      ], 600);
    } catch {}
    const pick = { url, meta, source: cand.url };
    if (link || meta.matches !== false) { chosen = pick; break; }
    fallback = fallback || pick;
  }
  const result = chosen || fallback;
  if (!result) return NextResponse.json({ found: false, reason: "Photos wouldn't download" });
  const { url, meta } = result;
  const found = { url: result.source };

  Object.assign(item, {
    image: url, thumbnail: url, status: "active", imageSource: link ? "link" : "store", productUrl: found.url,
    photoCheck: chosen ? undefined : "unsure",
    part: meta.part || item.part, color: meta.color, palette: meta.palette, tags: meta.tags, warmth: meta.warmth,
  });
  await saveLibrary(lib);
  return NextResponse.json({ found: true, item });
}
