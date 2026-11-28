"use client";
// Browser helpers: JSON fetch and image shrink+upload.
export async function api(url, body, method) {
  const res = await fetch(url, {
    method: method || (body ? "POST" : "GET"),
    headers: body ? { "content-type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && typeof window !== "undefined") window.location.href = "/login";
  if (!res.ok) throw new Error(data.error || `Something went wrong (${res.status})`);
  return data;
}

export async function shrink(file, max = 1280, quality = 0.86) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((r) => c.toBlob(r, "image/webp", quality));
}

export async function uploadImage(file, name = "photo", opts) {
  const blob = await shrink(file, opts?.max, opts?.quality);
  const form = new FormData();
  form.append("file", blob, `${name}.webp`);
  form.append("name", `${name}.webp`);
  const res = await fetch("/api/upload", { method: "POST", body: form });
  if (!res.ok) throw new Error("Upload failed");
  return (await res.json()).url;
}

export const PART_LABEL = { upperbody: "Tops", wholebody_up: "Layers", lowerbody: "Bottoms", shoes: "Shoes", accessories_up: "Extras" };
