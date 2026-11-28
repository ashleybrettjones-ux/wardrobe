// Applies the second inbox sweep: adds missed orders, removes items that were returned.
import { NextResponse } from "next/server";
import { getLibrary, saveLibrary } from "@/lib/store";
import { MISSED, NOT_MINE, returnRule } from "@/lib/additions";

export const dynamic = "force-dynamic";

function plan(lib) {
  const ids = new Set(lib.map((i) => i.id));
  const add = MISSED.filter((m) => !ids.has(m.id));
  const ret = lib.filter((i) => i.status !== "sold" && returnRule(i));
  const drop = lib.filter((i) => NOT_MINE.includes(i.id));
  return { add, ret, drop };
}

export async function GET() {
  const { add, ret, drop } = plan(await getLibrary());
  return NextResponse.json({ add: add.map((a) => `${a.brand} ${a.name}`), returned: [...ret, ...drop].map((r) => r.name) });
}

export async function POST() {
  let lib = await getLibrary();
  const { add, ret, drop } = plan(lib);
  lib = lib.filter((i) => !NOT_MINE.includes(i.id));
  for (const r of ret) {
    r.status = "sold";
    r.soldAt = new Date().toISOString();
    r.note = returnRule(r)?.why || "Returned";
  }
  for (const m of add) {
    lib.push({
      id: m.id, name: m.name, brand: m.brand, size: m.size, part: m.part, boughtOn: m.boughtOn,
      productLinks: m.links, image: "", status: "needs_photo", source: "email", wornCount: 0,
    });
  }
  await saveLibrary(lib);
  return NextResponse.json({ added: add.length, returned: ret.length + drop.length });
}
