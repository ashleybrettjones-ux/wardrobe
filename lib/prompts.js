// Shared prompt context: the wardrobe, the style profile and what Ash has told the app.

export const PARTS = {
  upperbody: "top",
  wholebody_up: "outer layer",
  lowerbody: "bottom",
  shoes: "shoes",
  accessories_up: "accessory",
};

export function inventoryText(items) {
  return items
    .filter((i) => i.status !== "sold")
    .map((i) => {
      const bits = [i.id, PARTS[i.part] || i.part, i.name];
      if (i.brand) bits.push(i.brand);
      if (i.color) bits.push(`colour ${i.color}`);
      if (i.tags?.length) bits.push(i.tags.join("/"));
      if (i.warmth) bits.push(`warmth ${i.warmth}/5`);
      bits.push(`worn ${i.wornCount || 0}x`);
      if (i.status === "needs_photo") bits.push("(no photo yet)");
      return bits.join(" | ");
    })
    .join("\n");
}

export function feedbackText(looks) {
  const recent = looks.filter((l) => l.status && l.status !== "suggested").slice(-40);
  if (!recent.length) return "No feedback yet.";
  return recent
    .map((l) => `${l.status.toUpperCase()}: ${l.title} [${l.itemIds.join(", ")}]${l.reason ? ` — "${l.reason}"` : ""}`)
    .join("\n");
}

export function stylistSystem(profile) {
  return `You are Ash's personal stylist. Ash is a Manchester-based founder in his late thirties, about 5'6"-5'7".

STYLE PROFILE (his own inspiration research):
${profile.styleNotes || "(none yet)"}

FIT NOTES:
${profile.fitNotes || "(none yet)"}

THINGS ASH HAS TOLD THE APP:
${(profile.learned || []).map((l) => `- ${l}`).join("\n") || "(nothing yet)"}

Styling principles: one statement piece per look; tonal or analogous colour with at most one controlled contrast; balance silhouette (fuller bottoms with cleaner tops); every look must be physically plausible and weather-appropriate; rotate in under-worn pieces rather than leaning on the same neutrals. Never plan around meetings or calendar events — weather only. Be specific and confident, British English, no fluff.`;
}
