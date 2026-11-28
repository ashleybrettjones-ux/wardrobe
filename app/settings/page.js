"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api, uploadImage } from "@/lib/client";

export default function Settings() {
  const [p, setP] = useState(null);
  const [saved, setSaved] = useState("");
  const [err, setErr] = useState("");
  useEffect(() => { api("/api/profile").then(setP).catch((e) => setErr(e.message)); }, []);

  async function save(patch) {
    setErr("");
    try { const next = await api("/api/profile", patch || p, "PUT"); setP(next); setSaved("Saved"); setTimeout(() => setSaved(""), 1500); }
    catch (e) { setErr(e.message); }
  }
  async function ref(kind, e) {
    const file = e.target.files?.[0]; if (!file) return;
    try { const url = await uploadImage(file, `ref-${kind}`, { max: kind === "body" ? 1400 : 1024, quality: 0.92 }); await save({ [kind === "body" ? "refBody" : "refFace"]: url }); }
    catch (er) { setErr(er.message); }
  }
  if (!p) return <><h1>You</h1><p className="muted">{err || "Loading…"}</p></>;

  return (
    <>
      <h1>You</h1>
      <p className="muted">What the stylist and the image model know about you.</p>

      <h2>Reference photos</h2>
      <p className="small muted">Used to draw you in every look. A clear face shot and a full-length shot in fitted clothes work best.</p>
      <div className="row">
        {["face", "body"].map((k) => {
          const url = k === "face" ? p.refFace : p.refBody;
          return (
            <label key={k} style={{ margin: 0, cursor: "pointer" }}>
              {url ? <img src={url} alt="" style={{ width: 120, height: 160, objectFit: "cover", borderRadius: 12 }} /> : <div className="tile missing" style={{ width: 120, height: 160 }}>Add {k}</div>}
              <span className="small">{k === "face" ? "Face" : "Full length"} — tap to change</span>
              <input type="file" accept="image/*" hidden onChange={(e) => ref(k, e)} />
            </label>
          );
        })}
      </div>

      <h2>Style notes</h2>
      <textarea value={p.styleNotes || ""} onChange={(e) => setP({ ...p, styleNotes: e.target.value })} style={{ minHeight: 220 }} />
      <h2>Fit</h2>
      <textarea value={p.fitNotes || ""} onChange={(e) => setP({ ...p, fitNotes: e.target.value })} />
      <h2>Rules it's learned</h2>
      <p className="small muted">Added when you pass on a look with a reason. Edit or delete freely, one per line.</p>
      <textarea value={(p.learned || []).join("\n")} onChange={(e) => setP({ ...p, learned: e.target.value.split("\n") })} />
      <div className="row" style={{ marginTop: 12 }}>
        <button onClick={() => save({ ...p, learned: (p.learned || []).map((l) => l.trim()).filter(Boolean) })}>Save</button>
        <span className="small muted">{saved}</span>
      </div>
      {err && <p className="error">{err}</p>}

      <h2>Setup</h2>
      <Link className="btn ghost" href="/import">Import from the old app</Link>
    </>
  );
}
