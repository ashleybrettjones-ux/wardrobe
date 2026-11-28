import Anthropic from "@anthropic-ai/sdk";
import OpenAI, { toFile } from "openai";

const claude = () => new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const openai = () => new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
export const CLAUDE_MODEL = () => process.env.CLAUDE_MODEL || "claude-opus-5-5";
export const IMAGE_MODEL = () => process.env.OPENAI_IMAGE_MODEL || "gpt-image-2.6-sunburst";

// Ask Claude for JSON. `content` can be a string or an array of content blocks (for images).
export async function askJSON(system, content, maxTokens = 4000) {
  const msg = await claude().messages.create({
    model: CLAUDE_MODEL(),
    max_tokens: maxTokens,
    system: system + "\n\nReply with a single valid JSON value only. No prose, no code fences.",
    messages: [{ role: "user", content }],
  });
  const text = msg.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  const start = text.search(/[\[{]/);
  const end = Math.max(text.lastIndexOf("}"), text.lastIndexOf("]"));
  return JSON.parse(text.slice(start, end + 1));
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
