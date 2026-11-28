"use client";
import { useState } from "react";

export default function Login() {
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  async function go(e) {
    e.preventDefault();
    const res = await fetch("/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ passcode: code }) });
    if (res.ok) window.location.href = "/";
    else setErr("That's not it.");
  }
  return (
    <form onSubmit={go} style={{ marginTop: "18vh" }}>
      <h1>Wardrobe</h1>
      <p className="muted">Enter your passcode.</p>
      <input type="password" value={code} onChange={(e) => setCode(e.target.value)} autoFocus />
      <div className="row" style={{ marginTop: 12 }}><button type="submit">Open</button></div>
      {err && <p className="error">{err}</p>}
    </form>
  );
}
