// Applies the second inbox sweep: adds missed orders, removes items that were returned.
import { NextResponse } from "next/server";
import { getLibrary, saveLibrary } from "@/lib/store";
import { MISSED, RETURNED } from "@/lib/additions";

export const dynamic = "force-dynamic";

function plan(lib) {
  const ids = new Set(lib.map((i) => i.id));
  const add = MISSED.filter((m) => !ids.has(m.id));
  const ret = lib.filter((i) => i.status !== "sold" && RETURNED.some((r) => i.name.toLowerCase().includes(r.match)));
  return { add, ret };
}

export async function GET() {
  const { add, ret } = plan(await getLibrary());
  return NextResponse.json({ add: add.map((a) => `${a.brand} ${a.name}`), returned: ret.map((r) => r.name) });
}

export async function POST() {
  const lib = await getLibrary();
  const { add, ret } = plan(lib);
  for (const r of ret) {
    r.status = "sold";
    r.soldAt = new Date().toISOString();
    r.note = RETURNED.find((x) => r.name.toLowerCase().includes(x.match))?.why || "Returned";
  }
  for (const m of add) {
    lib.push({
      id: m.id, name: m.name, brand: m.brand, size: m.size, part: m.part, boughtOn: m.boughtOn,
      productLinks: m.links, image: "", status: "needs_photo", source: "email", wornCount: 0,
    });
  }
  await saveLibrary(lib);
  return NextResponse.json({ added: add.length, returned: ret.length });
}
