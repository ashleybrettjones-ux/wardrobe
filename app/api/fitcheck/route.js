// Outfit check: Ash uploads a photo of what he wore; the stylist spots which of his pieces
// it is, says what worked, and what he could have done better — using only things he owns.
import { NextResponse } from "next/server";
import { getLibrary, saveLibrary, getProfile, saveProfile, getFitChecks, saveFitChecks } from "@/lib/store";
import { askJSON, imageBlock } from "@/lib/ai";
import { inventoryText, stylistSystem } from "@/lib/prompts";
import { getWeatherOn, weatherLine } from "@/lib/weather";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET() {
  return NextResponse.json(await getFitChecks());
}

async function check({ photo, date, note = "", countWorn = true }) {
  if (!photo) return NextResponse.json({ error: "Add a photo first" }, { status: 400 });
  const day = date || new Date().toISOString().slice(0, 10);
  const [lib, profile, weather, past] = await Promise.all([getLibrary(), getProfile(), getWeatherOn(day), getFitChecks()]);
  const owned = lib.filter((i) => i.status !== "sold");
  const recent = past.slice(0, 6).map((c) => `${c.date}: ${c.verdict}`).join("\n") || "none yet";

  const result = await askJSON(stylistSystem(profile), [
    imageBlock(photo),
    {
      type: "text",
      text: `This is a photo of what Ash actually wore on ${day}.
Weather that day in Manchester: ${weatherLine(weather)}.
${note ? `Ash's note: ${note}` : ""}

ASH'S WARDROBE (id | type | name | brand | ...):
${inventoryText(owned)}

His last few outfit checks (don't repeat the same advice word for word):
${recent}

Review the outfit honestly, like a good stylist friend: specific, kind, no flattery. Judge it on fit, proportion, colour, how it suits him, and whether it suited the weather. Every swap you suggest must be something he already owns (use ids from the wardrobe). Only suggest buying something if nothing he owns fixes it.

Return {
 "wearing": [{"id": wardrobe id or null if you can't match it, "what": short description of the piece in the photo}],
 "verdict": one punchy line summing up the outfit,
 "score": 1-10,
 "worked": [2-3 short points on what worked],
 "better": [{"change": what to do differently, "why": one sentence, "swapIds": [ids from his wardrobe to use instead, can be empty]}] (2-4),
 "alternative": {"title": short name, "itemIds": [a complete outfit from his wardrobe for the same day and weather], "why": one sentence},
 "weatherNote": one sentence on whether it suited the conditions,
 "lesson": one short, reusable rule for next time (e.g. "Cropped jackets look better with straight, not tapered, trousers")
}`,
    },
  ], 3000);

  const ids = new Set(owned.map((i) => i.id));
  const clean = (arr) => (arr || []).filter((id) => ids.has(id));
  result.wearing = (result.wearing || []).map((w) => ({ ...w, id: ids.has(w.id) ? w.id : null }));
  result.better = (result.better || []).map((b) => ({ ...b, swapIds: clean(b.swapIds) }));
  if (result.alternative) result.alternative.itemIds = clean(result.alternative.itemIds);

  const entry = { id: `fit-${Date.now()}`, date: day, photo, note, weather, ...result, createdAt: new Date().toISOString() };

  if (countWorn) {
    const worn = new Set(result.wearing.map((w) => w.id).filter(Boolean));
    for (const item of lib) if (worn.has(item.id)) { item.wornCount = (item.wornCount || 0) + 1; item.lastWorn = `${day}T12:00:00.000Z`; }
    if (worn.size) await saveLibrary(lib);
    entry.countedWorn = [...worn];
  }
  await saveFitChecks([entry, ...past].slice(0, 200));
  return NextResponse.json(entry);
}

// Save a check's lesson as a standing rule for the stylist, or delete a check.
async function act({ id, action }) {
  const checks = await getFitChecks();
  const c = checks.find((x) => x.id === id);
  if (!c) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (action === "remember" && c.lesson) {
    const profile = await getProfile();
    profile.learned = [...new Set([...(profile.learned || []), c.lesson])];
    await saveProfile(profile);
    c.remembered = true;
    await saveFitChecks(checks);
    return NextResponse.json(c);
  }
  if (action === "delete") {
    if (c.countedWorn?.length) {
      const lib = await getLibrary();
      for (const item of lib) if (c.countedWorn.includes(item.id)) item.wornCount = Math.max(0, (item.wornCount || 1) - 1);
      await saveLibrary(lib);
    }
    await saveFitChecks(checks.filter((x) => x.id !== id));
    return NextResponse.json({ deleted: true });
  }
  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

export async function POST(req) {
  try {
    const body = await req.json();
    return await (body.action ? act(body) : check(body));
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: `Couldn't finish that: ${e?.message || e}` }, { status: 500 });
  }
}
