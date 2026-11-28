// Tiny JSON + image store on Vercel Blob. Everything lives under a secret prefix
// (STORE_KEY) so blob URLs can't be guessed.
import { put, del, list } from "@vercel/blob";

const KEY = () => process.env.STORE_KEY || "wardrobe";
export const path = (p) => `${KEY()}/${p}`;

// Blob URLs are CDN-cached, so overwriting one file in place can serve stale data
// for a minute. Instead every save writes a new uniquely-named version, reads use
// the (uncached) list API to find the newest, and old versions are cleaned up.
async function versions(name) {
  const { blobs } = await list({ prefix: path(`db/${name}`), limit: 100 });
  return blobs
    .filter((b) => b.pathname.startsWith(path(`db/${name}.`)) || b.pathname.startsWith(path(`db/${name}-`)))
    .sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
}

export async function readJSON(name, fallback) {
  try {
    const [latest] = await versions(name);
    if (!latest) return fallback;
    const res = await fetch(latest.url, { cache: "no-store" });
    if (!res.ok) return fallback;
    return await res.json();
  } catch {
    return fallback;
  }
}

export async function writeJSON(name, data) {
  await put(path(`db/${name}.json`), JSON.stringify(data), {
    access: "public",
    addRandomSuffix: true,
    contentType: "application/json",
  });
  try {
    const old = (await versions(name)).slice(3);
    if (old.length) await del(old.map((b) => b.url));
  } catch {}
}

export async function putImage(name, body, contentType = "image/webp") {
  const blob = await put(path(`img/${name}`), body, {
    access: "public",
    addRandomSuffix: true,
    allowOverwrite: true,
    contentType,
  });
  return blob.url;
}

export async function removeBlob(url) {
  try { await del(url); } catch {}
}

// Documents
export const getLibrary = () => readJSON("library", []);
export const saveLibrary = (items) => writeJSON("library", items);
export const getLooks = () => readJSON("looks", []);
export const saveLooks = (looks) => writeJSON("looks", looks);
export const getProfile = () => readJSON("profile", { styleNotes: "", fitNotes: "", refBody: "", refFace: "", learned: [] });
export const saveProfile = (p) => writeJSON("profile", p);
export const getFitChecks = () => readJSON("fitchecks", []);
export const saveFitChecks = (c) => writeJSON("fitchecks", c);
export const getShop = () => readJSON("shop", { assessed: [], gaps: null });
export const saveShop = (s) => writeJSON("shop", s);
