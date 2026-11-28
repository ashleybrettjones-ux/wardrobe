import { NextResponse } from "next/server";
import { getLibrary } from "@/lib/store";
export const dynamic = "force-dynamic";
export async function GET() {
  return NextResponse.json(await getLibrary());
}
