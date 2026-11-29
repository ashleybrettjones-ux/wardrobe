// "Check my emails": pulls recent order emails from Gmail, has Claude pick out the clothes,
// and stages them for a quick yes/no before anything changes in the wardrobe.
//   GET                      → { ready, lastRun, pending }
//   POST { action: "scan" }  → reads new emails since the last check, returns pending
//   POST { action: "apply", add: [keys], returns: [itemIds] } → adds/removes, clears pending
import { NextResponse } from "next/server";
import { getLibrary, saveLibrary, readJSON, writeJSON } from "@/lib/store";
import { askJSON, FAST_MODEL } from "@/lib/ai";
import { fetchOrderEmails, gmailReady } from "@/lib/gmail";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

const getSync = () => readJSON("mailsync", { lastRun: null, seen: [], dismissed: [], pending: null });
const saveSync = (s) => writeJSON("mailsync", s);

const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const words = (s) => new Set(norm(s).split(" ").filter((w) => w.length > 2));
const keyOf = (i) => [norm(i.brand), norm(i.name), norm(i.colour), norm(i.size)].join("|");

const SYSTEM = `You read order emails for Ash, a UK menswear shopper, and pull out the clothes he bought or sent back.

For each email decide what it is:
- An order confirmation, receipt, dispatch or delivery notice → list every wearable item in it: clothing, shoes, bags, hats, gloves, scarves, belts, socks, sunglasses. Ignore non-wearables (homeware, food, tech, gift cards, beauty, services) and ignore anything Ash SOLD (Vinted, eBay, Depop sale notices).
- A return, refund or cancellation notice → list the items it says went back or were cancelled.
- Anything else (marketing, sale adverts, abandoned basket, back-in-stock, account emails) → nothing.

Item fields:
- brand: the maker (e.g. "Patagonia"), not the shop, unless the shop is the maker. Shop goes in "shop".
- name: product name without colour or size, tidied to title case (e.g. "Retro Pile Fleece Jacket").
- colour: as written (e.g. "Den Brown"), "" if not stated.
- size: as written (e.g. "L", "34", "UK 8", "34 x 30"), "" if not stated.
- part: "upperbody" (tees, shirts, polos, knits, jumpers, sweatshirts, hoodies), "wholebody_up" (jackets, coats, fleeces, gilets, overshirts, cardigans), "lowerbody" (trousers, jeans, shorts), "shoes", or "accessories_up" (hats, bags, gloves, scarves, belts, socks, sunglasses, jewellery).
- price: number in the email's currency, or null.
- link: a product page URL for this item if one appears in the email, else "".
- image: the email image URL that shows this item (match by alt text or order), else "".
- orderRef: order number if shown, else "".

Reply as JSON: { "emails": [ { "n": <email number>, "kind": "order" | "return" | "none", "shop": "", "items": [ ... ] } ] }`;

async function extract(emails) {
  const batches = [];
  for (let i = 0; i < emails.length; i += 6) batches.push(emails.slice(i, i + 6));
  const results = await Promise.all(batches.map(async (batch, b) => {
    const body = batch.map((e, j) => `=== EMAIL ${b * 6 + j} ===\nFrom: ${e.from}\nDate: ${e.date.slice(0, 10)}\nSubject: ${e.subject}\nImages:\n${e.images.join("\n") || "(none)"}\n\n${e.text}`).join("\n\n");
    try { return (await askJSON(SYSTEM, body, 4000, FAST_MODEL())).emails || []; }
    catch (e) { console.error("mail-import batch failed", e); return []; }
  }));
  return results.flat().map((r) => ({ ...r, email: emails[r.n] })).filter((r) => r.email);
}

// Best match for a returned item among things in the wardrobe (or about to be added).
function matchReturn(ret, pool) {
  let best = null, bestScore = 0;
  const rw = words(`${ret.name} ${ret.colour}`);
  for (const it of pool) {
    const brandOk = !ret.brand || norm(`${it.brand} ${it.name}`).includes(norm(ret.brand)) || norm(ret.brand).includes(norm(it.brand));
    if (!brandOk) continue;
    const iw = words(`${it.name} ${it.colour || ""}`);
    let score = [...rw].filter((w) => iw.has(w)).length;
    if (ret.size && it.size && norm(ret.size) === norm(it.size)) score += 1;
    if (ret.size && it.size && norm(ret.size) !== norm(it.size)) score -= 2;
    if (score > bestScore) { best = it; bestScore = score; }
  }
  return bestScore >= 2 ? best : null;
}

const slug = (s) => norm(s).replace(/ /g, "-").slice(0, 48);

async function scan() {
  const sync = await getSync();
  const since = sync.lastRun ? new Date(new Date(sync.lastRun).getTime() - 2 * 864e5) : new Date(Date.now() - 21 * 864e5);
  const seen = new Set(sync.seen || []);
  const emails = await fetchOrderEmails(since, { skip: seen });
  const found = emails.length ? await extract(emails) : [];

  const lib = await getLibrary();
  const have = new Set(lib.map((i) => keyOf({ ...i, name: i.name.split(" — ")[0], colour: i.name.split(" — ")[1] || "" })));
  const dismissed = new Set(sync.dismissed || []);
  const prev = sync.pending || { add: [], returns: [] };

  const add = new Map(prev.add.map((a) => [a.key, a]));
  const rets = [];
  for (const r of found) {
    for (const it of r.items || []) {
      if (!it?.name) continue;
      const item = { ...it, shop: r.shop || "", date: r.email.date.slice(0, 10), subject: r.email.subject };
      if (r.kind === "order") {
        const key = keyOf(item);
        if (have.has(key) || dismissed.has(key) || add.has(key)) continue;
        add.set(key, { key, ...item });
      } else if (r.kind === "return") rets.push(item);
    }
  }

  // Ordered and sent back within the same window → just don't add it.
  const returns = [...prev.returns];
  for (const r of rets) {
    const pending = matchReturn(r, [...add.values()]);
    if (pending) { add.delete(pending.key); continue; }
    const owned = matchReturn(r, lib.filter((i) => i.status !== "sold").map((i) => ({ ...i, colour: i.name.split(" — ")[1] || "" })));
    if (owned && !returns.some((x) => x.id === owned.id)) returns.push({ id: owned.id, name: `${owned.brand ? owned.brand + " " : ""}${owned.name}`, why: `${r.shop || r.brand} ${/refund/i.test(r.subject) ? "refund" : "return"}, ${r.date}` });
  }

  const pendingOut = { scannedAt: new Date().toISOString(), emails: emails.length, add: [...add.values()], returns };
  await saveSync({
    ...sync,
    lastRun: new Date().toISOString(),
    seen: [...seen, ...emails.map((e) => e.id)].slice(-800),
    pending: pendingOut.add.length || pendingOut.returns.length ? pendingOut : null,
  });
  return pendingOut;
}

async function apply({ add: keys = [], returns: retIds = [] }) {
  const sync = await getSync();
  const p = sync.pending || { add: [], returns: [] };
  const lib = await getLibrary();
  const ids = new Set(lib.map((i) => i.id));
  const chosen = p.add.filter((a) => keys.includes(a.key));
  const added = [];
  for (const a of chosen) {
    let id = slug(`${a.brand}-${a.name}-${a.colour}`) || `item-${Date.now()}`;
    while (ids.has(id)) id += "-2";
    ids.add(id);
    const item = {
      id,
      name: a.colour ? `${a.name} — ${a.colour}` : a.name,
      brand: a.brand || a.shop || "",
      size: a.size || "",
      part: a.part || "upperbody",
      boughtOn: a.date,
      price: a.price ?? undefined,
      productLinks: [a.link, a.image].filter(Boolean),
      image: "",
      status: "needs_photo",
      source: "email",
      wornCount: 0,
    };
    lib.push(item);
    added.push(id);
  }
  let removed = 0;
  for (const r of p.returns.filter((r) => retIds.includes(r.id))) {
    const it = lib.find((i) => i.id === r.id);
    if (!it) continue;
    it.status = "sold"; it.soldAt = new Date().toISOString(); it.note = `Returned — ${r.why}`;
    removed++;
  }
  await saveLibrary(lib);
  // Anything left unticked won't be offered again.
  const dismissed = [...(sync.dismissed || []), ...p.add.filter((a) => !keys.includes(a.key)).map((a) => a.key)].slice(-500);
  await saveSync({ ...sync, pending: null, dismissed });
  return { added, removed };
}

export async function GET() {
  const s = await getSync();
  return NextResponse.json({ ready: gmailReady(), lastRun: s.lastRun, pending: s.pending });
}

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  try {
    if (body.action === "apply") return NextResponse.json(await apply(body));
    if (!gmailReady()) return NextResponse.json({ error: "Gmail isn't connected yet — add GMAIL_USER and GMAIL_APP_PASSWORD in Vercel." }, { status: 400 });
    return NextResponse.json(await scan());
  } catch (e) {
    console.error(e);
    const msg = /auth|credentials|login/i.test(e?.message || "") ? "Gmail refused the login — check the app password in Vercel." : e?.message || String(e);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
