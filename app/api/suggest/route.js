// Suggest outfits for today's weather from what Ash owns.
import { NextResponse } from "next/server";
import { getLibrary, getLooks, saveLooks, getProfile } from "@/lib/store";
import { askJSON } from "@/lib/ai";
import { getWeather, weatherLine } from "@/lib/weather";
import { inventoryText, feedbackText, stylistSystem } from "@/lib/prompts";

export const maxDuration = 120;

async function handle(req) {
  const { note = "", count = 3, mustInclude = [] } = await req.json().catch(() => ({}));
  const [lib, looks, profile, weather] = await Promise.all([getLibrary(), getLooks(), getProfile(), getWeather()]);
  const usable = lib.filter((i) => i.status === "active");
  const byId = Object.fromEntries(usable.map((i) => [i.id, i]));

  const result = await askJSON(
    stylistSystem(profile),
    `Today in Manchester: ${weatherLine(weather)}.
${note ? `Ash's note for today: "${note}"` : ""}
${mustInclude.length ? `Each look must include: ${mustInclude.join(", ")}` : ""}

WARDROBE (id | type | name | ...):
${inventoryText(usable)}

RECENT FEEDBACK (learn from it — repeat what he kept/wore, avoid what he rejected and why):
${feedbackText(looks)}

Create ${count} distinct outfits for today. Each needs exactly one top and one bottom, plus an outer layer if the weather calls for it, and shoes. Use only ids from the wardrobe. Return:
[{"title": short evocative name, "itemIds": [ids], "why": one or two sentences on why it works today, "styling": one line of how to wear it (tuck, roll, socks...)}]`,
    2500
  );

  const suggestions = (Array.isArray(result) ? result : result.outfits || [])
    .map((o) => ({ ...o, itemIds: (o.itemIds || []).filter((id) => byId[id]) }))
    .filter((o) => o.itemIds.length >= 2)
    .map((o) => ({
      id: `look-${crypto.randomUUID()}`,
      ...o,
      status: "suggested",
      weather: weatherLine(weather),
      createdAt: new Date().toISOString(),
    }));

  await saveLooks([...looks, ...suggestions].slice(-500));
  return NextResponse.json({ weather, suggestions });
}

export async function POST(req) {
  try {
    return await handle(req);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: `Couldn't finish that: ${e?.message || e}` }, { status: 500 });
  }
}
