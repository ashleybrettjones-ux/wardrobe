import { NextResponse } from "next/server";
import { getWeather } from "@/lib/weather";
export const dynamic = "force-dynamic";
export async function GET() {
  return NextResponse.json(await getWeather());
}
