// Looks log + feedback. status: suggested | kept | worn | rejected
import { NextResponse } from "next/server";
import { getLooks, saveLooks, getLibrary, saveLibrary, getProfile, saveProfile } from "@/lib/store";
import { askJSON } from "@/lib/ai";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET() {
  const looks = await getLooks();
  return NextResponse.json(looks.filter((l) => l.status !== "suggested" || l.image).reverse());
}

export async function POST(req) {
  const { lookId, status, reason = "" } = await req.json();
  const looks = await getLooks();
  const look = looks.find((l) => l.id === lookId);
  if (!look) return NextResponse.json({ error: "Not found" }, { status: 404 });
  look.status = status;
  look.reason = reason;
  look.updatedAt = new Date().toISOString();
  if (status === "worn") look.wornOn = look.updatedAt;
  await saveLooks(looks);

  if (status === "worn") {
    const lib = await getLibrary();
    for (const item of lib) {
      if (look.itemIds.includes(item.id)) {
        item.wornCount = (item.wornCount || 0) + 1;
        item.lastWorn = look.updatedAt;
      }
    }
    await saveLibrary(lib);
  }

  // A rejection with a reason becomes a standing rule the stylist follows.
  if (status === "rejected" && reason.trim()) {
    try {
      const profile = await getProfile();
      const { rule } = await askJSON(
        "Turn a menswear styling complaint into one short, general, reusable rule for a stylist.",
        `Look: ${look.title}. Ash rejected it saying: "${reason}". Existing rules: ${JSON.stringify(profile.learned || [])}. Return {"rule": "..."} or {"rule": ""} if it's already covered or too specific to generalise.`,
        200
      );
      if (rule) await saveProfile({ ...profile, learned: [...(profile.learned || []), rule].slice(-40) });
    } catch (e) { console.error(e); }
  }
  return NextResponse.json(look);
}
