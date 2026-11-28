// Commit an import from the old app: replaces the library and seeds the profile.
import { NextResponse } from "next/server";
import { saveLibrary, getProfile, saveProfile } from "@/lib/store";
export async function POST(req) {
  const { items, profile } = await req.json();
  if (!Array.isArray(items)) return NextResponse.json({ error: "items missing" }, { status: 400 });
  await saveLibrary(items);
  if (profile) await saveProfile({ ...(await getProfile()), ...profile });
  return NextResponse.json({ ok: true, count: items.length });
}
