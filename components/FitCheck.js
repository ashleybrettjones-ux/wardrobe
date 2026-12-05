"use client";
// "How did I do?" — upload a photo of what you wore and get honest notes plus swaps from your own wardrobe.
import { useEffect, useRef, useState } from "react";
import { api, uploadImage } from "@/lib/client";

const today = () => new Date().toISOString().slice(0, 10);

function Pieces({ ids, items }) {
  const list = (ids || []).map((id) => items[id]).filter(Boolean);
  if (!list.length) return null;
  return (
    <>
      <div className="strip" style={{ marginTop: 6 }}>
        {list.map((i) => i.image ? <img key={i.id} className="thumb" src={i.image} alt={i.name} title={i.name} /> : <div key={i.id} className="thumb tile missing">{i.name}</div>)}
      </div>
      <p className="small muted" style={{ marginTop: 4 }}>{list.map((i) => i.name).join(" · ")}</p>
    </>
  );
}

function Chat({ c, items, onUpdate }) {
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const end = useRef(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [c.chat?.length, busy]);
  async function send() {
    const text = msg.trim();
    if (!text) return;
    setBusy(true); setErr("");
    onUpdate({ ...c, chat: [...(c.chat || []), { role: "me", text }] });
    setMsg("");
    try { onUpdate(await api("/api/fitcheck", { id: c.id, action: "reply", message: text })); }
    catch (e) { setErr(e.message); setMsg(text); onUpdate(c); }
    setBusy(false);
  }
  return (
    <div style={{ marginTop: 14 }}>
      <h4>Talk it through</h4>
      {(c.chat || []).map((m, n) => (
        <div key={n} style={{ display: "flex", justifyContent: m.role === "me" ? "flex-end" : "flex-start", margin: "6px 0" }}>
          <div style={{ maxWidth: "85%", padding: "8px 12px", borderRadius: 14, background: m.role === "me" ? "var(--accent)" : "var(--card, rgba(127,127,127,.12))", color: m.role === "me" ? "#fff" : "inherit", border: m.role === "me" ? "none" : "1px solid rgba(127,127,127,.2)" }}>
            <p className="small" style={{ margin: 0, whiteSpace: "pre-wrap" }}>{m.text}</p>
            {m.itemIds?.length > 0 && <Pieces ids={m.itemIds} items={items} />}
          </div>
        </div>
      ))}
      {busy && <p className="small muted"><span className="spinner" /> Thinking…</p>}
      <div ref={end} />
      <div className="row" style={{ marginTop: 6, flexWrap: "nowrap" }}>
        <input type="text" value={msg} onChange={(e) => setMsg(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
          placeholder={c.chat?.length ? "Reply…" : "e.g. Would the brown fleece have worked better?"} style={{ flex: 1, minWidth: 0 }} disabled={busy} />
        <button onClick={send} disabled={busy || !msg.trim()}>Send</button>
      </div>
      {err && <p className="error">{err}</p>}
    </div>
  );
}

function CheckCard({ c: initial, items, onChange, startOpen }) {
  const [c, setC] = useState(initial);
  useEffect(() => setC(initial), [initial]);
  const [open, setOpen] = useState(!!startOpen);
  const [busy, setBusy] = useState("");
  const [remembered, setRemembered] = useState(c.remembered);
  async function act(action) {
    if (action === "delete" && !confirm("Delete this outfit check?")) return;
    setBusy(action);
    try { await api("/api/fitcheck", { id: c.id, action }); action === "remember" ? setRemembered(true) : onChange(); } catch (e) { alert(e.message); }
    setBusy("");
  }
  return (
    <div className="card">
      <div className="spread">
        <h3>{new Date(c.date).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}</h3>
        {c.score ? <span className="muted small">{c.score}/10</span> : null}
      </div>
      <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
        <img src={c.photo} alt="What I wore" style={{ width: 110, borderRadius: 12, objectFit: "cover", flexShrink: 0 }} />
        <div>
          <p style={{ marginTop: 0 }}><b>{c.verdict}</b></p>
          {c.weather && typeof c.weather === "object" && <p className="small muted">{c.weather.summary}, {c.weather.low}–{c.weather.high}°C</p>}
        </div>
      </div>
      {!open ? (
        <button className="ghost" style={{ marginTop: 10 }} onClick={() => setOpen(true)}>{c.chat?.length ? `Read the notes · ${c.chat.filter((m) => m.role === "me").length} replies` : "Read the notes and reply"}</button>
      ) : (
        <>
          {c.worked?.length > 0 && (<><h4>What worked</h4><ul>{c.worked.map((w, n) => <li key={n}>{w}</li>)}</ul></>)}
          {c.better?.length > 0 && (
            <>
              <h4>What you could have done</h4>
              {c.better.map((b, n) => (
                <div key={n} style={{ marginBottom: 10 }}>
                  <p style={{ margin: 0 }}><b>{b.change}</b> {b.why}</p>
                  <Pieces ids={b.swapIds} items={items} />
                </div>
              ))}
            </>
          )}
          {c.alternative?.itemIds?.length > 0 && (
            <>
              <h4>Same day, from your wardrobe: {c.alternative.title}</h4>
              <p className="small">{c.alternative.why}</p>
              <Pieces ids={c.alternative.itemIds} items={items} />
            </>
          )}
          {c.weatherNote && <p className="small"><b>Weather:</b> {c.weatherNote}</p>}
          {c.lesson && (
            <div className="card" style={{ background: "transparent", marginTop: 12 }}>
              <p className="small" style={{ margin: 0 }}><b>Rule for next time:</b> {c.lesson}</p>
              {remembered ? <p className="small muted" style={{ marginBottom: 0 }}>The stylist will use this from now on.</p> : (
                <button className="ghost" style={{ marginTop: 8 }} onClick={() => act("remember")} disabled={!!busy}>{busy === "remember" ? "Saving…" : "Use this in future suggestions"}</button>
              )}
            </div>
          )}
          {c.wearing?.length > 0 && (
            <p className="small muted" style={{ marginTop: 10 }}>
              Spotted: {c.wearing.map((w) => (w.id && items[w.id] ? items[w.id].name : `${w.what} (not in your wardrobe)`)).join(" · ")}
            </p>
          )}
          <Chat c={c} items={items} onUpdate={setC} />
          <div className="row" style={{ marginTop: 8 }}>
            <button className="ghost" onClick={() => setOpen(false)}>Hide</button>
            <button className="bad" onClick={() => act("delete")} disabled={!!busy}>Delete</button>
          </div>
        </>
      )}
    </div>
  );
}

export default function FitCheck({ items }) {
  const [checks, setChecks] = useState([]);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [date, setDate] = useState(today());
  const [note, setNote] = useState("");
  const [countWorn, setCountWorn] = useState(true);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [fresh, setFresh] = useState("");
  const input = useRef(null);
  const load = () => api("/api/fitcheck").then(setChecks).catch(() => {});
  useEffect(() => { load(); }, []);

  function pick(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f); setPreview(URL.createObjectURL(f)); setErr("");
  }
  async function submit() {
    setErr("");
    try {
      setBusy("Uploading…");
      const photo = await uploadImage(file, `worn-${Date.now()}`, { max: 1600 });
      setBusy("Looking at your outfit… (up to a minute)");
      const c = await api("/api/fitcheck", { photo, date, note, countWorn });
      setChecks((cur) => [c, ...cur]);
      setFresh(c.id);
      setFile(null); setPreview(""); setNote(""); setDate(today());
      if (input.current) input.current.value = "";
    } catch (e) { setErr(e.message); }
    setBusy("");
  }

  return (
    <>
      <div className="card">
        <h3>How did I do?</h3>
        <p className="muted small">Upload a photo of what you wore. You'll get honest notes, and swaps using only things you own.</p>
        <input ref={input} type="file" accept="image/*" onChange={pick} style={{ display: "none" }} />
        {preview ? <img src={preview} alt="" style={{ width: "100%", maxHeight: 360, objectFit: "contain", borderRadius: 12, marginBottom: 10 }} /> : null}
        <div className="row">
          <button className={preview ? "ghost" : ""} onClick={() => input.current?.click()} disabled={!!busy}>{preview ? "Change photo" : "Add a photo"}</button>
        </div>
        {preview && (
          <>
            <label style={{ marginTop: 10 }}>Day worn</label>
            <input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} />
            <label style={{ marginTop: 10 }}>Anything to add? (optional)</label>
            <input type="text" placeholder="e.g. felt too boxy, was freezing" value={note} onChange={(e) => setNote(e.target.value)} />
            <label className="small" style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 10 }}>
              <input type="checkbox" checked={countWorn} onChange={(e) => setCountWorn(e.target.checked)} style={{ width: "auto" }} />
              Count these pieces as worn
            </label>
            <div className="row" style={{ marginTop: 10 }}>
              <button onClick={submit} disabled={!!busy}>{busy ? <><span className="spinner" /> {busy}</> : "Check my outfit"}</button>
            </div>
          </>
        )}
        {err && <p className="error">{err}</p>}
      </div>
      {checks.map((c) => <CheckCard key={c.id} c={c} items={items} onChange={load} startOpen={c.id === fresh} />)}
    </>
  );
}
