import { putImage } from "@/lib/store";
import { askJSON, imageBlock, composeImage } from "@/lib/ai";

export async function identify(photoUrl, hint = "") {
  return askJSON(
    "You catalogue menswear for a digital wardrobe.",
    [
      imageBlock(photoUrl),
      {
        type: "text",
        text: `Identify the single main garment in this photo${hint ? ` (owner's note: ${hint})` : ""}. Return {"name": short descriptive name e.g. "grey oversized crewneck sweatshirt", "brand": brand if visible or known from the note else "", "part": one of "upperbody" (tops, shirts, knits, sweats), "wholebody_up" (jackets, coats, overshirts worn as outer layer), "lowerbody", "shoes", "accessories_up", "color": main colour as hex, "palette": [up to 3 hex], "tags": [3-6 short style tags], "warmth": 1-5}`,
      },
    ],
    800
  );
}

export async function cutout(photoUrl, name) {
  const png = await composeImage({
    prompt: `Product photo of exactly this garment (${name}) alone, laid flat or on an invisible mannequin, front view, on a plain pure white background, soft even studio light. Keep its exact colour, fabric, graphics, logos and proportions. No person, no hanger, no props.`,
    imageUrls: [photoUrl],
    size: "1024x1024",
    quality: "low",
  });
  return putImage(`garment-${Date.now()}.png`, png, "image/png");
}

