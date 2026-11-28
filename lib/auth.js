import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const COOKIE = "wd_auth";

export async function token() {
  const data = new TextEncoder().encode(`wardrobe:${process.env.APP_PASSCODE || ""}`);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function requireAuth() {
  const jar = await cookies();
  if (jar.get(COOKIE)?.value !== (await token())) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  return null;
}
