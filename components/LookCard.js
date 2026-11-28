"use client";
import { useState } from "react";
import { api } from "@/lib/client";

export default function LookCard({ look, items, onChange }) {
  const [image, setImage] = useState(look.image);
  const [status, setStatus] = useState(look.status);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState("");
  const pieces = look.itemIds.map((id) => items[id]).filter(Boolean);

  async function render() {
    setBusy("render"); setErr("");
    try { const { url } = await api("/api/render", { lookId: look.id }); setImage(url); }
    catch (e) { setErr(e.message); }
    setBusy("");
  }
  async function feedback(s, why = "") {
    setBusy(s); setErr("");
    try { await api("/api/looks", { lookId: look.id, status: s, reason: why }); setStatus(s); setAsking(false); onChange?.(); }
    catch (e) { setErr(e.message); }
    setBusy("");
  }

  return (
    <div className="card">
      <div className="spread">
        <h3>{look.title}</h3>
        {status !== "suggested" && <span className="muted small">{status === "worn" ? "Worn" : status === "kept" ? "Saved" : "Passed"}</span>}
      </div>
      {look.why && <p className="muted">{look.why}</p>}
      {look.styling && <p className="small"><b>How:</b> {look.styling}</p>}
      {image ? (
        <img className="render" src={image} alt={look.title} />
      ) : (
        <div className="strip">
          {pieces.map((i) => i.image ? <img key={i.id} className="thumb" src={i.image} alt={i.name} title={i.name} /> : <div key={i.id} className="thumb tile missing">{i.name}</div>)}
        </div>
      )}
      <p className="small muted" style={{ marginTop: 8 }}>{pieces.map((i) => i.name).join(" · ")}</p>
      <div className="row" style={{ marginTop: 10 }}>
        {!image && (
          <button onClick={render} disabled={!!busy}>
            {busy === "render" ? <><span className="spinner" /> Dressing you… (up to a minute)</> : "See it on me"}
          </button>
        )}
        {status === "suggested" && !asking && (
          <>
            <button className="good" onClick={() => feedback("worn")} disabled={!!busy}>Wearing this</button>
            <button className="ghost" onClick={() => feedback("kept")} disabled={!!busy}>Save</button>
            <button className="bad" onClick={() => setAsking(true)} disabled={!!busy}>Not for me</button>
          </>
        )}
        {status === "kept" && <button className="good" onClick={() => feedback("worn")} disabled={!!busy}>Wearing this today</button>}
      </div>
      {asking && (
        <div style={{ marginTop: 10 }}>
          <label>What's wrong with it? (teaches the stylist)</label>
          <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. too many colours, hate those shorts in winter" />
          <div className="row" style={{ marginTop: 8 }}>
            <button className="bad" onClick={() => feedback("rejected", reason)} disabled={!!busy}>Pass on it</button>
            <button className="ghost" onClick={() => setAsking(false)}>Cancel</button>
          </div>
        </div>
      )}
      {err && <p className="error">{err}</p>}
    </div>
  );
}
