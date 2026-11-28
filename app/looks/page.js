"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import LookCard from "@/components/LookCard";
import FitCheck from "@/components/FitCheck";

const FILTERS = [["checks", "Outfit checks"], ["all", "All"], ["kept", "Saved"], ["worn", "Worn"], ["rejected", "Passed"]];

export default function Looks() {
  const [looks, setLooks] = useState(null);
  const [items, setItems] = useState({});
  const [f, setF] = useState(() => (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("tab") === "checks" ? "checks" : "all"));
  const load = () => api("/api/looks").then(setLooks);
  useEffect(() => {
    load();
    api("/api/library").then((lib) => setItems(Object.fromEntries(lib.map((i) => [i.id, i]))));
  }, []);
  const shown = (looks || []).filter((l) => f === "all" || l.status === f);
  return (
    <>
      <h1>Looks</h1>
      <p className="muted">Everything you've saved, worn or passed on. Passing with a reason teaches the stylist. Outfit checks give you notes on what you actually wore.</p>
      <div className="chips">
        {FILTERS.map(([k, v]) => <button key={k} className={`chip ${f === k ? "on" : ""}`} onClick={() => setF(k)}>{v}</button>)}
      </div>
      {f === "checks" ? <FitCheck items={items} /> : looks === null ? <p className="muted">Loading…</p> : shown.length ? shown.map((l) => <LookCard key={l.id} look={l} items={items} onChange={load} />) : <p className="muted">Nothing here yet.</p>}
    </>
  );
}
