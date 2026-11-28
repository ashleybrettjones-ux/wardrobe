// Wardrobe gap analysis: what single buys would unlock the most outfits.
import { NextResponse } from "next/server";
import { getLibrary, getLooks, getProfile, getShop, saveShop } from "@/lib/store";
import { askJSON } from "@/lib/ai";
import { inventoryText, feedbackText, stylistSystem, PARTS } from "@/lib/prompts";
import { getWeather, weatherLine } from "@/lib/weather";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

async function handle() {
  const [lib, looks, profile, weather] = await Promise.all([getLibrary(), getLooks(), getProfile(), getWeather()]);
  const active = lib.filter((i) => i.status !== "sold");
  const counts = Object.entries(PARTS).map(([k, v]) => `${v}: ${active.filter((i) => i.part === k).length}`).join(", ");
  const neverWorn = active.filter((i) => !i.wornCount).length;

  const gaps = await askJSON(
    stylistSystem(profile),
    `Counts by type: ${counts}. Items never logged as worn: ${neverWorn}. Current weather: ${weatherLine(weather)}. Month: ${new Date().toLocaleString("en-GB", { month: "long" })}.

WARDROBE:
${inventoryText(active)}

FEEDBACK:
${feedbackText(looks)}

Find the 5 most valuable gaps — single purchases that would unlock the most new outfits with what he already owns, suited to the season and his style. Also flag over-supplied categories. Return {"summary": 2 sentences, "oversupplied": ["..."], "gaps": [{"item": specific thing to buy e.g. "chunky cream fisherman knit", "why": 1-2 sentences, "pairsWith": [ids], "search": a search phrase, "stores": [2-3 UK stores that fit his taste, e.g. END., Parlez, Urban Industry, Represent, Arc'teryx, Yards]}]}`,
    2500
  );
  const shop = await getShop();
  shop.gaps = { ...gaps, at: new Date().toISOString() };
  await saveShop(shop);
  return NextResponse.json(shop.gaps);
}

export async function POST(req) {
  try {
    return await handle(req);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: `Couldn't finish that: ${e?.message || e}` }, { status: 500 });
  }
}
