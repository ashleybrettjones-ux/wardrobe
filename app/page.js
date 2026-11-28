"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import LookCard from "@/components/LookCard";

export default function Today() {
  const [weather, setWeather] = useState(null);
  const [items, setItems] = useState({});
  const [looks, setLooks] = useState([]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    api("/api/weather").then(setWeather).catch(() => {});
    api("/api/library").then((lib) => setItems(Object.fromEntries(lib.map((i) => [i.id, i])))).catch((e) => setErr(e.message));
  }, []);

  async function styleMe() {
    setBusy(true); setErr("");
    try { const r = await api("/api/suggest", { note }); setLooks(r.suggestions); if (r.weather) setWeather(r.weather); }
    catch (e) { setErr(e.message); }
    setBusy(false);
  }

  const count = Object.values(items).filter((i) => i.status === "active").length;
  const greeting = new Date().getHours() < 12 ? "Morning, Ash" : new Date().getHours() < 18 ? "Afternoon, Ash" : "Evening, Ash";

  return (
    <>
      <h1>{greeting}</h1>
      <p className="muted">{new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })} · Ancoats</p>

      <div className="card">
        {weather ? (
          <>
            <div className="weather">
              <span className="temp">{weather.now}°</span>
              <span>{weather.summary}<br /><span className="muted small">feels {weather.feels}° · {weather.low}–{weather.high}° · rain {weather.rain}% · wind {weather.wind} km/h</span></span>
            </div>
          </>
        ) : <p className="muted">Checking the weather…</p>}
      </div>

      <label>Anything to steer it? (optional)</label>
      <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. gig tonight, want to wear the new Arc'teryx" />
      <div className="row" style={{ margin: "12px 0 6px" }}>
        <button onClick={styleMe} disabled={busy || !count}>{busy ? <><span className="spinner" /> Pulling looks together…</> : looks.length ? "Try again" : "Style me"}</button>
        <span className="muted small">{count ? `${count} pieces to pick from` : "Import your wardrobe in You → Import"}</span>
      </div>
      {err && <p className="error">{err}</p>}

      {looks.map((l) => <LookCard key={l.id} look={l} items={items} />)}
    </>
  );
}
