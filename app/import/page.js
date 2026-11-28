"use client";
// One-off importer: pick the old app's `wardrobe/data` folder on your Mac.
import { useState } from "react";
import { api, uploadImage } from "@/lib/client";

const PROBABLY_SOLD = ["leopard print jacket", "camouflage jacket"];
const FIT_NOTES = `Height 5'6"–5'7". Trousers: waist ~34, 30" inseam; wants trousers with some movement — not baggy, not heavy, not tight (loved the Represent Core Pant; Carhartt and Uniqlo felt too baggy/heavy). Tops: L in regular-fit brands, M in oversized brands like Represent.`;

function guessPart(name) {
  const n = name.toLowerCase();
  if (/jacket|coat|overshirt|parka|gilet|vest/.test(n)) return "wholebody_up";
  if (/pant|trouser|short|jean|chino|cut-off/.test(n)) return "lowerbody";
  if (/sneaker|trainer|shoe|boot/.test(n)) return "shoes";
  if (/cap|6-panel|belt|sock|beanie|hat/.test(n)) return "accessories_up";
  return "upperbody";
}

export default function Import() {
  const [files, setFiles] = useState(null);
  const [log, setLog] = useState([]);
  const [done, setDone] = useState(0);
  const [total, setTotal] = useState(0);
  const [busy, setBusy] = useState(false);
  const say = (m) => setLog((l) => [...l, m]);

  async function run() {
    setBusy(true); setLog([]);
    try {
      const map = Object.fromEntries([...files].map((f) => [f.name, f]));
      const read = async (n) => (map[n] ? await map[n].text() : null);
      const library = JSON.parse((await read("library.json")) || "[]");
      const emails = JSON.parse((await read("email-import-2026-11.json")) || "{}");
      const styleNotes = (await read("style-inspo.md")) || "";
      say(`Found ${library.length} items from the old app, ${emails.added?.length || 0} from your order emails.`);

      // Reference photos
      const profile = { styleNotes, fitNotes: FIT_NOTES };
      if (map["ref-face.png"]) profile.refFace = await uploadImage(map["ref-face.png"], "ref-face", { max: 1024, quality: 0.92 });
      if (map["ref-body.png"]) profile.refBody = await uploadImage(map["ref-body.png"], "ref-body", { max: 1400, quality: 0.92 });
      say(profile.refFace ? "Reference photos uploaded." : "No reference photos found — add them in You.");

      // Garment images, 4 at a time
      setTotal(library.length);
      const items = new Array(library.length);
      let next = 0, count = 0;
      async function worker() {
        while (next < library.length) {
          const idx = next++;
          const it = library[idx];
          const file = map[(it.image || "").split("/").pop()];
          let image = "";
          for (let attempt = 0; attempt < 3 && file && !image; attempt++) {
            try { image = await uploadImage(file, it.id, { max: 900, quality: 0.85 }); } catch {}
          }
          items[idx] = {
            id: it.id, name: it.name, part: it.part, color: it.color, palette: it.palette, tags: it.tags,
            image, thumbnail: image, status: image ? "active" : "needs_photo", source: "v1", wornCount: 0,
            reviewSold: PROBABLY_SOLD.includes(it.name.toLowerCase()),
          };
          setDone(++count);
        }
      }
      await Promise.all([worker(), worker(), worker(), worker()]);

      // Order-email items (no photos yet)
      const fromEmail = (emails.added || []).map((e, n) => ({
        id: `email-${n}-${e.item.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`.slice(0, 80),
        name: `${e.item}${e.colour ? ` — ${e.colour}` : ""}`,
        brand: e.store, size: e.size, part: guessPart(e.item),
        image: "", status: "needs_photo", source: "email", boughtOn: e.date, wornCount: 0,
        note: e.maybe_in_library ? "Bought before the July import — may already be in your wardrobe" : e.note || "",
      }));

      const res = await api("/api/import", { items: [...items, ...fromEmail], profile });
      say(`Done — ${res.count} items saved. ${items.filter((i) => i.reviewSold).length} flagged as possibly sold.`);
    } catch (e) {
      say(`Stopped: ${e.message}`);
    }
    setBusy(false);
  }

  return (
    <>
      <h1>Import</h1>
      <p className="muted">On your Mac, choose the <b>data</b> folder inside your old <b>wardrobe</b> folder. Your clothes, order-email list, style notes and reference photos all come across. Running it again replaces the wardrobe, so do it once.</p>
      <input type="file" webkitdirectory="" directory="" multiple onChange={(e) => setFiles(e.target.files)} />
      <div className="row" style={{ margin: "12px 0" }}>
        <button onClick={run} disabled={!files || busy}>{busy ? <><span className="spinner" /> Importing…</> : "Import"}</button>
        {files && <span className="muted small">{files.length} files selected</span>}
      </div>
      {total > 0 && <div className="progress"><div style={{ width: `${(done / total) * 100}%` }} /></div>}
      {total > 0 && <p className="small muted">{done} / {total} garments</p>}
      {log.map((l, i) => <p key={i} className="small">{l}</p>)}
    </>
  );
}
