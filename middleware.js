import { NextResponse } from "next/server";

async function token() {
  const data = new TextEncoder().encode(`wardrobe:${process.env.APP_PASSCODE || ""}`);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function middleware(req) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/login") || pathname.startsWith("/api/login") || pathname.startsWith("/api/cron")) {
    return NextResponse.next();
  }
  if (req.cookies.get("wd_auth")?.value === (await token())) return NextResponse.next();
  if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  return NextResponse.redirect(new URL("/login", req.url));
}

export const config = { matcher: ["/((?!_next|icon.svg|manifest.webmanifest|favicon.ico).*)"] };
