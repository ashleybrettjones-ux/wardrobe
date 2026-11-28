"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";

export default function Shop() {
  const [shop, setShop] = useState({ assessed: [], gaps: null });
  const [items, setItems] = useState({});
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [renders, setRenders] = useState({});

  useEffect(() => {
    api("/api/shop").then(setShop).catch((e) => setErr(e.message));
    api("/api/library").then((lib) => setItems(Object.fromEntries(lib.map((i) => [i.id, i]))));
  }, []);

  async function assess() {
    if (!url.trim()) return;
    setBusy("assess"); setErr("");
    try { const entry = await api("/api/shop", { url: url.trim() }); setShop({ ...shop, assessed: [entry, ...shop.assessed] }); setUrl(""); }
    catch (e) { setErr(e.message); }
    setBusy("");
  }
  async function gaps() {
    setBusy("gaps"); setErr("");
    try { const g = await api("/api/gaps", {}); setShop({ ...shop, gaps: g }); }
    catch (e) { setErr(e.message); }
    setBusy("");
  }
  async function tryOn(entry) {
    const look = entry.unlocks?.[0];
    setBusy(entry.id); setErr("");
    try {
      const { url } = await api("/api/render", { itemIds: look?.itemIds || [], extraImages: [{ url: entry.image, label: entry.product }] });
      setRenders({ ...renders, [entry.id]: url });
    } catch (e) { setErr(e.message); }
    setBusy("");
  }
  const names = (ids = []) => ids.map((id) => items[id]?.name).filter(Boolean).join(" + ");

  return (
    <>
      <h1>Shop</h1>
      <p className="muted">Paste any product link. I'll tell you if it earns a place, what it goes with, and show it on you.</p>
      <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.endclothing.com/gb/…" inputMode="url" />
      <div className="row" style={{ margin: "10px 0" }}>
        <button onClick={assess} disabled={busy === "assess"}>{busy === "assess" ? <><span className="spinner" /> Weighing it up…</> : "Should I buy it?"}</button>
      </div>
      {err && <p className="error">{err}</p>}

      <h2>What's missing</h2>
      {shop.gaps ? (
        <div className="card">
          <p>{shop.gaps.summary}</p>
          {shop.gaps.oversupplied?.length ? <p className="small muted">Plenty of: {shop.gaps.oversupplied.join(", ")}</p> : null}
          {shop.gaps.gaps?.map((g, n) => (
            <div key={n} style={{ borderTop: "1px solid var(--line)", paddingTop: 10, marginTop: 10 }}>
              <h3>{n + 1}. {g.item}</h3>
              <p className="small">{g.why}</p>
              {g.pairsWith?.length ? <p className="small muted">Goes with: {names(g.pairsWith)}</p> : null}
              <p className="small muted">Try: {(g.stores || []).join(", ")} — search “{g.search}”</p>
            </div>
          ))}
          <p className="small muted" style={{ marginTop: 10 }}>Updated {new Date(shop.gaps.at).toLocaleDateString("en-GB")}</p>
        </div>
      ) : <p className="muted">Run a gap check to see which single buys would unlock the most outfits.</p>}
      <button className="ghost" onClick={gaps} disabled={busy === "gaps"}>{busy === "gaps" ? <><span className="spinner" /> Auditing your wardrobe…</> : shop.gaps ? "Refresh gaps" : "Find my gaps"}</button>

      <h2>Checked</h2>
      {shop.assessed?.length ? shop.assessed.map((e) => (
        <div key={e.id} className="card">
          <div className="spread">
            <h3>{e.product}</h3>
            <span className={`verdict ${e.verdict}`}>{e.verdict}</span>
          </div>
          <p className="small muted">{[e.brand, e.price, e.size && `size ${e.size}`].filter(Boolean).join(" · ")}</p>
          {renders[e.id] ? <img className="render" src={renders[e.id]} alt="" /> : e.image ? <img src={e.image} alt="" style={{ width: "100%", maxHeight: 260, objectFit: "contain", background: "#fff", borderRadius: 12 }} /> : null}
          <p style={{ marginTop: 10 }}><b>{e.headline}</b></p>
          <p className="small">{e.reasoning}</p>
          {e.unlocks?.map((u, n) => <p key={n} className="small muted">• {u.title}: {names(u.itemIds)}</p>)}
          {e.duplicates?.length ? <p className="small muted">Already have similar: {names(e.duplicates)}</p> : null}
          <div className="row" style={{ marginTop: 8 }}>
            {e.image && !renders[e.id] && <button onClick={() => tryOn(e)} disabled={!!busy}>{busy === e.id ? <><span className="spinner" /> Dressing you…</> : "See it on me"}</button>}
            <a className="btn ghost" href={e.url} target="_blank" rel="noreferrer">Open</a>
          </div>
        </div>
      )) : <p className="muted">Nothing checked yet.</p>}
    </>
  );
}
