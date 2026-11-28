// Render Ash wearing a look (wardrobe items and/or shop products).
import { NextResponse } from "next/server";
import { getLibrary, getLooks, saveLooks, getProfile, putImage } from "@/lib/store";
import { composeImage } from "@/lib/ai";
import { PARTS } from "@/lib/prompts";

export const maxDuration = 300;

export async function POST(req) {
  const { lookId, itemIds = [], extraImages = [], styling = "" } = await req.json();
  const [lib, looks, profile] = await Promise.all([getLibrary(), getLooks(), getProfile()]);
  if (!profile.refFace && !profile.refBody) {
    return NextResponse.json({ error: "Add your reference photos in Settings first." }, { status: 400 });
  }
  const look = lookId ? looks.find((l) => l.id === lookId) : null;
  const ids = look ? look.itemIds : itemIds;
  const items = ids.map((id) => lib.find((i) => i.id === id)).filter((i) => i && i.image);
  const garments = [
    ...items.map((i) => ({ url: i.image, label: `${PARTS[i.part] || "item"}: ${i.name}` })),
    ...extraImages.map((e) => ({ url: e.url, label: e.label || "new item" })),
  ].slice(0, 8);

  const refs = [profile.refFace, profile.refBody].filter(Boolean);
  const imageUrls = [...refs, ...garments.map((g) => g.url)];
  const prompt = `Photorealistic full-length photo of the man shown in the first ${refs.length} reference image(s). Keep his exact face, beard, hair, skin tone, height and body shape — do not slim, idealise or change him. He is wearing ONLY these garments, shown in the following reference images in order: ${garments
    .map((g, n) => `(${n + 1}) ${g.label}`)
    .join("; ")}. Reproduce each garment faithfully: same colour, fabric, fit, graphics, logos and proportions. ${look?.styling || styling || ""} Hood down (any hood rests on the shoulders), head up, facing the camera with a relaxed, natural expression — do not copy the pose, head angle or expression from the reference photos. Natural relaxed standing pose, full body head to toe including shoes, plain light-grey studio backdrop, soft natural light, editorial menswear lookbook style. No text, no phone, no extra accessories.`;

  const png = await composeImage({ prompt, imageUrls, size: "1024x1536" });
  const url = await putImage(`look-${Date.now()}.png`, png, "image/png");

  if (look) {
    look.image = url;
    await saveLooks(looks);
  }
  return NextResponse.json({ url });
}
