import { NextResponse } from "next/server";
import { getProfile, saveProfile } from "@/lib/store";
export const dynamic = "force-dynamic";
export async function GET() {
  return NextResponse.json(await getProfile());
}
export async function PUT(req) {
  const current = await getProfile();
  const next = { ...current, ...(await req.json()) };
  await saveProfile(next);
  return NextResponse.json(next);
}
