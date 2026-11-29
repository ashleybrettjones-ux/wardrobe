// Reads recent order emails straight from Gmail over IMAP, using a Google app password
// stored in Vercel (GMAIL_USER + GMAIL_APP_PASSWORD). Read-only: nothing is marked,
// moved or deleted.
import { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";

export const gmailReady = () => !!(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);

// Gmail search: anything that smells like an order, dispatch, return or refund.
const QUERY =
  '(subject:(order OR "thank you for your" OR confirmed OR confirmation OR dispatched OR shipped OR "on its way" OR delivered OR refund OR return OR returned OR cancelled OR receipt OR purchase) ' +
  'OR from:(shopify OR orders OR order OR noreply OR no-reply)) ' +
  '-from:vinted -subject:(newsletter OR webinar OR invoice OR statement) -category:social';

function strip(html) {
  return html
    .replace(/<(style|script|head)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>|<\/(p|div|tr|li|h\d)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&pound;/g, "£").replace(/&#163;/g, "£")
    .replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"')
    .replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n").trim();
}

// Product thumbnails in the email (skip logos, tracking pixels and social icons).
function images(html) {
  const out = [];
  for (const m of html.matchAll(/<img[^>]+src=["']([^"']+)["'][^>]*>/gi)) {
    const src = m[1], tag = m[0];
    if (!/^https:/.test(src)) continue;
    if (/logo|icon|pixel|spacer|track|open\.|facebook|instagram|twitter|tiktok|youtube|pinterest|badge|banner|\.gif(\?|$)/i.test(src + tag)) continue;
    const w = +(tag.match(/width=["']?(\d+)/i)?.[1] || 0);
    if (w && w < 50) continue;
    const alt = tag.match(/alt=["']([^"']*)/i)?.[1] || "";
    out.push(alt ? `${src} (alt: ${alt.slice(0, 80)})` : src);
  }
  return [...new Set(out)].slice(0, 12);
}

// Returns [{ id, from, subject, date, text, images }] for matching emails since `since`.
export async function fetchOrderEmails(since, { max = 60, skip = new Set() } = {}) {
  const client = new ImapFlow({
    host: "imap.gmail.com", port: 993, secure: true,
    auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD.replace(/\s/g, "") },
    logger: false,
  });
  await client.connect();
  try {
    // All Mail, so archived emails count too.
    const boxes = await client.list();
    const all = boxes.find((b) => b.specialUse === "\\All")?.path || "INBOX";
    const lock = await client.getMailboxLock(all, { readOnly: true });
    try {
      const days = Math.max(1, Math.ceil((Date.now() - since.getTime()) / 864e5));
      const uids = (await client.search({ gmraw: `newer_than:${days}d ${QUERY}` }, { uid: true })) || [];
      const recent = uids.slice(-max * 2);
      const out = [];
      for await (const msg of client.fetch(recent, { uid: true, source: true, internalDate: true, envelope: true }, { uid: true })) {
        const id = msg.envelope?.messageId || `uid-${msg.uid}`;
        if (skip.has(id) || new Date(msg.internalDate) < since) continue;
        const mail = await simpleParser(msg.source);
        const html = mail.html || "";
        const text = (mail.text && mail.text.length > 200 ? mail.text : strip(html || mail.textAsHtml || "")).slice(0, 7000);
        out.push({
          id,
          from: mail.from?.text || "",
          subject: mail.subject || "",
          date: (mail.date || msg.internalDate).toISOString(),
          text,
          images: images(html),
        });
      }
      return out.sort((a, b) => a.date.localeCompare(b.date)).slice(-max);
    } finally {
      lock.release();
    }
  } finally {
    await client.logout().catch(() => {});
  }
}
