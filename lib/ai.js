import Anthropic from "@anthropic-ai/sdk";
import OpenAI, { toFile } from "openai";

const claude = () => new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const openai = () => new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
export const CLAUDE_MODEL = () => process.env.CLAUDE_MODEL || "claude-opus-5-5";
export const FAST_MODEL = () => process.env.CLAUDE_FAST_MODEL || "claude-haiku-5-5";
export const IMAGE_MODEL = () => process.env.OPENAI_IMAGE_MODEL || "gpt-image-2.6-sunburst";

// Ask Claude for JSON. `content` can be a string or an array of content blocks (for images).
// Generous token budget (you only pay for what's used), one retry if the reply is cut off
// or isn't valid JSON, and a retry without images if Claude can't download one.
export async function askJSON(system, content, maxTokens = 4000, model) {
  const budget = Math.max(maxTokens, 6000);
  const call = async (c, tokens) => {
    const msg = await claude().messages.create({
      model: model || CLAUDE_MODEL(),
      max_tokens: tokens,
      system: system + "\n\nReply with a single valid JSON value only. No prose, no code fences.",
      messages: [{ role: "user", content: c }],
    });
    const text = msg.content.filter((b) => b.type === "text").map((b) => b.text).join("");
    return { text, cut: msg.stop_reason === "max_tokens" };
  };
  const parse = (text) => {
    const start = text.search(/[\[{]/);
    const end = Math.max(text.lastIndexOf("}"), text.lastIndexOf("]"));
    if (start < 0 || end <= start) throw new Error("Claude didn't return JSON");
    return JSON.parse(text.slice(start, end + 1));
  };
  let c = content;
  let r;
  try {
    r = await call(c, budget);
  } catch (e) {
    // An image Claude couldn't fetch (shop sites often block bots) — try again without it.
    if (Array.isArray(c) && c.some((b) => b.type === "image") && /image/i.test(e.message || "")) {
      c = c.filter((b) => b.type !== "image");
      r = await call(c, budget);
    } else throw e;
  }
  try {
    if (r.cut) throw new Error("cut off");
    return parse(r.text);
  } catch {
    r = await call(c, budget * 2);
    return parse(r.text);
  }
}

export function imageBlock(url) {
  return { type: "image", source: { type: "url", url } };
}

async function fileFromUrl(url, name) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Couldn't load image ${url}`);
  const type = res.headers.get("content-type") || "image/png";
  const ext = type.includes("webp") ? "webp" : type.includes("jpeg") || type.includes("jpg") ? "jpg" : "png";
  return toFile(Buffer.from(await res.arrayBuffer()), `${name}.${ext}`, { type });
}

// Edit/compose images with the image model. Returns a PNG buffer.
export async function composeImage({ prompt, imageUrls, size = "1024x1536", quality }) {
  const files = await Promise.all(imageUrls.map((u, i) => fileFromUrl(u, `ref${i}`)));
  const res = await openai().images.edit({
    model: IMAGE_MODEL(),
    image: files,
    prompt,
    size,
    quality: quality || process.env.OPENAI_IMAGE_QUALITY || "medium",
  });
  return Buffer.from(res.data[0].b64_json, "base64");
}
