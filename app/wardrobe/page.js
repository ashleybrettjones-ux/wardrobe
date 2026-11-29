"use client";
import { useEffect, useRef, useState } from "react";
import { api, uploadImage, PART_LABEL } from "@/lib/client";
import LookCard from "@/components/LookCard";

export default function Wardrobe() {
  const [lib, setLib] = useState(null);
  const [f, setF] = useState("all");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(null);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [looks, setLooks] = useState([]);
  const [auto, setAuto] = useState(null);
  const [link, setLink] = useState("");
  const addRef = useRef();
  const photoRef = useRef();

  const load = () => api("/api/library").then(setLib).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);
  const [sync, setSync] = useState(null);
  useEffect(() => { api("/api/sync-orders").then(setSync).catch(() => {}); }, []);
  async function applySync() {
    setSync({ ...sync, busy: true });
    const r = await api("/api/sync-orders", {}).catch((e) => ({ error: e.message }));
    setSync(r.error ? { ...sync, busy: false, error: r.error } : null);
    await load();
    if (!r.error) setF("needs");
  }

  // Check my emails for new orders
  const [mail, setMail] = useState(null);
  const [pick, setPick] = useState({});
  useEffect(() => { api("/api/mail-import").then((m) => { setMail(m); if (m.pending) tickAll(m.pending); }).catch(() => {}); }, []);
  function tickAll(p) { setPick(Object.fromEntries([...p.add.map((a) => [a.key, true]), ...p.returns.map((r) => [r.id, true])])); }
  async function scanMail() {
    setMail({ ...mail, busy: "scan", error: "" });
    try { const p = await api("/api/mail-import", { action: "scan" }); tickAll(p); setMail({ ...mail, busy: "", lastRun: p.scannedAt, pending: p.add.length || p.returns.length ? p : null, empty: !(p.add.length || p.returns.length), checked: p.emails }); }
    catch (e) { setMail({ ...mail, busy: "", error: e.message }); }
  }
  async function applyMail() {
    const p = mail.pending;
    setMail({ ...mail, busy: "apply" });
    try {
      const r = await api("/api/mail-import", { action: "apply", add: p.add.filter((a) => pick[a.key]).map((a) => a.key), returns: p.returns.filter((x) => pick[x.id]).map((x) => x.id) });
      setMail({ ...mail, busy: "", pending: null, done: `Added ${r.added.length}${r.removed ? `, took out ${r.removed} returned` : ""}.` });
      const fresh = await api("/api/library"); setLib(fresh);
      const todo = fresh.filter((i) => r.added.includes(i.id));
      if (todo.length) { setF("needs"); findPhotos(todo); }
    } catch (e) { setMail({ ...mail, busy: "", error: e.message }); }
  }

  const items = lib || [];
  const byId = Object.fromEntries(items.map((i) => [i.id, i]));
  const active = items.filter((i) => i.status !== "sold");
  const needs = active.filter((i) => i.status === "needs_photo");
  const review = active.filter((i) => i.reviewSold);
  const chips = [["all", `All ${active.length}`], ...Object.entries(PART_LABEL).map(([k, v]) => [k, `${v} ${active.filter((i) => i.part === k).length}`])];
  if (needs.length) chips.push(["needs", `Need photos ${needs.length}`]);
  if (review.length) chips.push(["review", `Sold? ${review.length}`]);
  chips.push(["sold", "Sold"]);

  const shown = items.filter((i) => {
    if (f === "sold") return i.status === "sold";
    if (i.status === "sold") return false;
    if (f === "needs") return i.status === "needs_photo";
    if (f === "review") return i.reviewSold;
    if (f !== "all" && i.part !== f) return false;
    return !q || `${i.name} ${i.brand || ""} ${(i.tags || []).join(" ")}`.toLowerCase().includes(q.toLowerCase());
  });

  async function addNew(e) {
    const file = e.target.files?.[0]; if (!file) return;
    setBusy("add"); setErr("");
    try { const url = await uploadImage(file, "new"); const item = await api("/api/items", { photoUrl: url }); setLib([item, ...items]); setOpen(item); }
    catch (er) { setErr(er.message); }
    setBusy(""); e.target.value = "";
  }
  async function addFromLink() {
    const l = prompt("Paste a product link (any shop):");
    if (!l) return;
    setBusy("add"); setErr("");
    try { const item = await api("/api/items", { link: l.trim() }); setLib([item, ...items]); setOpen(item); }
    catch (er) { setErr(er.message); }
    setBusy("");
  }
  async function update(body) {
    setBusy(body.photoUrl ? "photo" : "update"); setErr("");
    try { const item = await api(`/api/items/${open.id}`, body, "PATCH"); setLib(items.map((i) => (i.id === item.id ? item : i))); setOpen(body.status === "sold" ? null : item); }
    catch (er) { setErr(er.message); }
    setBusy("");
  }
  async function addPhoto(e) {
    const file = e.target.files?.[0]; if (!file) return;
    try { const url = await uploadImage(file, "item"); await update({ photoUrl: url }); } catch (er) { setErr(er.message); }
    e.target.value = "";
  }
  async function findPhotos(only) {
    const todo = only || items.filter((i) => i.status === "needs_photo");
    let found = 0;
    const missed = [];
    for (let n = 0; n < todo.length; n++) {
      setAuto(`Checking ${n + 1} of ${todo.length} — ${todo[n].name}`);
      try {
        const r = await api(`/api/items/${todo[n].id}/autophoto`, {});
        if (r.found) { found++; setLib((cur) => cur.map((i) => (i.id === r.item.id ? r.item : i))); }
        else missed.push(`${todo[n].name}: ${r.reason || "no photo"}`);
      } catch (e) { missed.push(`${todo[n].name}: ${e.message}`); }
    }
    setAuto(`Found ${found} of ${todo.length}.${missed.length ? " Still missing — " + missed.join("; ") : ""}`);
  }
  async function autoOne(withLink) {
    setBusy("auto"); setErr("");
    try {
      const r = await api(`/api/items/${open.id}/autophoto`, withLink ? { link } : {});
      if (r.found) { setLib(items.map((i) => (i.id === r.item.id ? r.item : i))); setOpen(r.item); setLink(""); }
      else setErr(r.reason || "Couldn't find a matching photo — try a product link or snap it.");
    } catch (er) { setErr(er.message); }
    setBusy("");
  }
  async function styleAround() {
    setBusy("style"); setErr("");
    try { const r = await api("/api/suggest", { count: 2, mustInclude: [open.id] }); setLooks(r.suggestions); setOpen(null); }
    catch (er) { setErr(er.message); }
    setBusy("");
  }

  return (
    <>
      <div className="spread">
        <h1>Wardrobe</h1>
        <div className="row">
          <button className="ghost" onClick={addFromLink} disabled={busy === "add"}>+ Link</button>
          <button onClick={() => addRef.current.click()} disabled={busy === "add"}>{busy === "add" ? <><span className="spinner" /> Adding…</> : "+ Photo"}</button>
        </div>
        <input ref={addRef} type="file" accept="image/*" hidden onChange={addNew} />
      </div>
      {err && <p className="error">{err}</p>}
      {mail && (
        <div className="card">
          {!mail.pending ? (
            <div className="spread">
              <div>
                <p><b>New orders</b></p>
                <p className="small muted">{mail.done || (mail.empty ? `Nothing new${mail.checked ? ` in ${mail.checked} emails` : ""}.` : mail.lastRun ? `Last checked ${new Date(mail.lastRun).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : "Pull clothes you've ordered straight from your emails.")}</p>
              </div>
              <button onClick={scanMail} disabled={!!mail.busy || !mail.ready}>{mail.busy === "scan" ? <><span className="spinner" /> Reading emails…</> : "Check emails"}</button>
            </div>
          ) : (
            <>
              <p><b>Found in your emails</b></p>
              {mail.pending.add.map((a) => (
                <label key={a.key} className="row small" style={{ alignItems: "flex-start", gap: 8, margin: "6px 0" }}>
                  <input type="checkbox" checked={!!pick[a.key]} onChange={(e) => setPick({ ...pick, [a.key]: e.target.checked })} style={{ width: "auto", marginTop: 3 }} />
                  <span>{a.brand} {a.name}{a.colour ? ` — ${a.colour}` : ""}{a.size ? `, ${a.size}` : ""}<span className="muted"> · {a.shop || a.brand}, {new Date(a.date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span></span>
                </label>
              ))}
              {mail.pending.returns.length > 0 && <p className="small" style={{ marginTop: 10 }}><b>Sent back — take out of the wardrobe</b></p>}
              {mail.pending.returns.map((r) => (
                <label key={r.id} className="row small" style={{ alignItems: "flex-start", gap: 8, margin: "6px 0" }}>
                  <input type="checkbox" checked={!!pick[r.id]} onChange={(e) => setPick({ ...pick, [r.id]: e.target.checked })} style={{ width: "auto", marginTop: 3 }} />
                  <span>{r.name}<span className="muted"> · {r.why}</span></span>
                </label>
              ))}
              <p className="small muted">Untick anything that isn't yours.</p>
              <button onClick={applyMail} disabled={!!mail.busy}>{mail.busy === "apply" ? <><span className="spinner" /> Updating…</> : "Update my wardrobe"}</button>
            </>
          )}
          {!mail.ready && <p className="small muted" style={{ marginTop: 6 }}>Needs Gmail connecting first (an app password in Vercel).</p>}
          {mail.error && <p className="error">{mail.error}</p>}
        </div>
      )}
      {sync && (sync.add?.length > 0 || sync.returned?.length > 0) && (
        <div className="card">
          <p><b>Missed orders found in your inbox</b></p>
          <p className="small">{sync.add.length} to add{sync.returned.length ? `, and ${sync.returned.length} you returned to take out (${sync.returned.join(", ")})` : ""}.</p>
          <button onClick={applySync} disabled={sync.busy}>{sync.busy ? <><span className="spinner" /> Updating…</> : "Update my wardrobe"}</button>
          {sync.error && <p className="error">{sync.error}</p>}
        </div>
      )}
      {looks.map((l) => <LookCard key={l.id} look={l} items={byId} />)}
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search — e.g. navy, Represent, knit" style={{ marginTop: 10 }} />
      <div className="chips">
        {chips.map(([k, v]) => <button key={k} className={`chip ${f === k ? "on" : ""}`} onClick={() => setF(k)}>{v}</button>)}
      </div>
      {f === "needs" && (
        <div className="card">
          <p className="small">These came from your order emails. I can pull the official product photos from most of the shops' sites.</p>
          <button onClick={findPhotos} disabled={!!auto && !auto.startsWith("Found")}>Find shop photos</button>
          {auto && <p className="small muted" style={{ marginTop: 8 }}>{auto}</p>}
        </div>
      )}
      {f === "review" && <p className="small muted">These look like things you've sold on Vinted. Tap each to confirm.</p>}
      {lib === null ? <p className="muted">Loading…</p> : (
        <div className="grid">
          {shown.map((i) => i.image ? (
            <button key={i.id} className="tile" onClick={() => setOpen(i)}>
              <img src={i.image} alt={i.name} loading="lazy" />
              {i.photoCheck ? <span className="tag" style={{ background: "var(--accent)" }}>check photo</span> : i.wornCount ? <span className="tag">{i.wornCount}×</span> : null}
            </button>
          ) : (
            <button key={i.id} className="tile missing" onClick={() => setOpen(i)}>{i.brand ? `${i.brand} — ` : ""}{i.name}</button>
          ))}
        </div>
      )}

      {open && (
        <div className="sheet" onClick={() => setOpen(null)}>
          <div onClick={(e) => e.stopPropagation()}>
            {open.image && <img src={open.image} alt="" style={{ width: "100%", maxHeight: 320, objectFit: "contain", background: "#fff", borderRadius: 14 }} />}
            <h2 style={{ marginTop: 12 }}>{open.name}</h2>
            <p className="muted small">
              {[open.brand, open.size && `size ${open.size}`, PART_LABEL[open.part], `worn ${open.wornCount || 0}×`].filter(Boolean).join(" · ")}
              {open.lastWorn ? ` · last ${new Date(open.lastWorn).toLocaleDateString("en-GB")}` : ""}
            </p>
            {open.note && <p className="small muted">{open.note}</p>}
            {open.photoCheck && (
              <div className="row" style={{ marginBottom: 8 }}>
                <span className="small">Not 100% sure this is the right photo.</span>
                <button className="ghost" onClick={() => update({ photoCheck: null })} disabled={!!busy}>Looks right</button>
              </div>
            )}
            {open.status === "needs_photo" && (
              <>
                <p className="small">No photo yet. Snap it (I'll tidy it into a clean cutout), find it on the shop's site, or paste a product or image link.</p>
                <div className="row">
                  <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="Product or image link (optional)" style={{ flex: 1, minWidth: 0 }} />
                  <button className="ghost" onClick={() => autoOne(!!link.trim())} disabled={!!busy}>{busy === "auto" ? <><span className="spinner" /> Looking…</> : link.trim() ? "Use link" : "Find shop photo"}</button>
                </div>
              </>
            )}
            <div className="row" style={{ marginTop: 12 }}>
              {open.status === "sold" ? (
                <button className="ghost" onClick={() => update({ status: "active" })}>Back in the wardrobe</button>
              ) : (
                <>
                  <button onClick={() => photoRef.current.click()} disabled={!!busy}>{busy === "photo" ? <><span className="spinner" /> Processing…</> : open.status === "needs_photo" ? "Add photo" : "Replace photo"}</button>
                  {open.status === "active" && <button className="ghost" onClick={styleAround} disabled={!!busy}>{busy === "style" ? <><span className="spinner" /> Styling…</> : "Style around this"}</button>}
                  {open.reviewSold && <button className="ghost" onClick={() => update({ reviewSold: false })} disabled={!!busy}>Still have it</button>}
                  <button className="bad" onClick={() => update({ status: "sold", reviewSold: false })} disabled={!!busy}>Sold / gone</button>
                </>
              )}
              <input ref={photoRef} type="file" accept="image/*" hidden onChange={addPhoto} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
