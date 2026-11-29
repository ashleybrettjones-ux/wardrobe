// Suggest outfits for today's weather from what Ash owns.
import { NextResponse } from "next/server";
import { getLibrary, getLooks, saveLooks, getProfile } from "@/lib/store";
import { askJSON } from "@/lib/ai";
import { getWeather, getWeek, weatherLine } from "@/lib/weather";
import { inventoryText, feedbackText, stylistSystem } from "@/lib/prompts";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

// "10 outfits for this week" → plan across the week's forecast; otherwise a few for today.
const WORDS = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
function readNote(note, fallback) {
  const t = note.toLowerCase();
  const m = t.match(/\b(\d{1,2}|two|three|four|five|six|seven|eight|nine|ten)\b\W{0,3}(?:potential\s+|different\s+|new\s+)?(?:outfits?|looks?|fits?)/);
  const n = m ? Number(WORDS[m[1]] || m[1]) : 0;
  const week = /\b(week|weekly|next few days|days)\b/.test(t);
  return { count: Math.min(Math.max(n || (week ? 7 : fallback), 1), 10), week };
}

async function handle(req) {
  const { note = "", count: asked = 3, mustInclude = [] } = await req.json().catch(() => ({}));
  const { count, week } = readNote(note, asked);
  const [lib, looks, profile, weather, days] = await Promise.all([getLibrary(), getLooks(), getProfile(), getWeather(), week ? getWeek() : []]);
  const usable = lib.filter((i) => i.status === "active");
  const byId = Object.fromEntries(usable.map((i) => [i.id, i]));

  const result = await askJSON(
    stylistSystem(profile),
    `${week && days.length ? `This week in Manchester:\n${days.map((d) => `${d.day} ${d.date}: ${d.line}`).join("\n")}` : `Today in Manchester: ${weatherLine(weather)}.`}
${note ? `Ash's note for today: "${note}"` : ""}
${mustInclude.length ? `Each look must include: ${mustInclude.join(", ")}` : ""}

WARDROBE (id | type | name | ...):
${inventoryText(usable)}

RECENT FEEDBACK (learn from it — repeat what he kept/wore, avoid what he rejected and why):
${feedbackText(looks)}

Create ${count} distinct outfits${week ? " spread across the week — give each a \"day\" (Mon, Tue...) and dress it for that day's forecast; don't repeat a hero piece two days running" : " for today"}. Keep "why" and "styling" short. Each needs exactly one top and one bottom, plus an outer layer if the weather calls for it, and shoes. Use only ids from the wardrobe. Return:
[{${week ? '"day": "Mon", ' : ""}"title": short evocative name, "itemIds": [ids], "why": one or two sentences on why it works today, "styling": one line of how to wear it (tuck, roll, socks...)}]`,
    Math.max(2500, 450 * count + 800)
  );

  const suggestions = (Array.isArray(result) ? result : result.outfits || [])
    .map((o) => ({ ...o, itemIds: (o.itemIds || []).filter((id) => byId[id]) }))
    .filter((o) => o.itemIds.length >= 2)
    .map((o) => ({
      id: `look-${crypto.randomUUID()}`,
      ...o,
      title: o.day ? `${o.day} · ${o.title}` : o.title,
      status: "suggested",
      weather: o.day ? days.find((d) => d.day === o.day)?.line || weatherLine(weather) : weatherLine(weather),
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
