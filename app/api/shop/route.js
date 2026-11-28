// "Should I buy this?" — paste a product link; Claude judges it against what Ash owns.
import { NextResponse } from "next/server";
import { getLibrary, getProfile, getShop, saveShop } from "@/lib/store";
import { askJSON, imageBlock } from "@/lib/ai";
import { inventoryText, stylistSystem } from "@/lib/prompts";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

const meta = (html, prop) =>
  html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]+content=["']([^"']+)`, "i"))?.[1] ||
  html.match(new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${prop}["']`, "i"))?.[1] || "";

export async function GET() {
  return NextResponse.json(await getShop());
}

export async function POST(req) {
  const { url, note = "" } = await req.json();
  let html = "";
  try {
    const res = await fetch(url, { headers: { "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148" } });
    html = await res.text();
  } catch {}
  const title = meta(html, "og:title") || html.match(/<title>([^<]+)/i)?.[1] || "";
  const image = meta(html, "og:image");
  const price = meta(html, "product:price:amount") || meta(html, "og:price:amount");
  const text = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").slice(0, 6000);

  const [lib, profile] = await Promise.all([getLibrary(), getProfile()]);
  const content = [];
  if (image) content.push(imageBlock(image));
  content.push({
    type: "text",
    text: `Product page: ${url}
Title: ${title}
Price: ${price}
${note ? `Ash's note: ${note}` : ""}
Page text (may be partial): ${text}

ASH'S WARDROBE:
${inventoryText(lib)}

Judge whether Ash should buy this. Return {"product": name, "brand": "", "price": "£..", "verdict": "buy" | "maybe" | "skip", "headline": one punchy line, "reasoning": 2-4 sentences (fit with his style, what it adds, any duplication), "unlocks": [{"title": look name, "itemIds": [ids from his wardrobe to wear it with]}] (up to 3), "duplicates": [ids of things he already owns that do the same job], "size": suggested size if you can infer it from his fit notes}`,
  });
  const verdict = await askJSON(stylistSystem(profile), content, 1500);
  const entry = { id: `shop-${Date.now()}`, url, image, ...verdict, assessedAt: new Date().toISOString() };
  const shop = await getShop();
  shop.assessed = [entry, ...(shop.assessed || [])].slice(0, 100);
  await saveShop(shop);
  return NextResponse.json(entry);
}
