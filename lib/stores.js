// Shopify storefronts Ash buys from. Their public search + product .js endpoints
// give us official product photos for items bought online.
export const SHOPIFY = {
  "represent": "https://uk.representclo.com",
  "power goods": "https://power-goods.co",
  "parlez": "https://parlez.co.uk",
  "cllub": "https://cllub.uk",
  "noah": "https://noahny.com",
  "cherry la": "https://cherryla.com",
  "urban industry": "https://www.urbanindustry.co.uk",
  "heathen goods": "https://heathengoods.com",
  "mlvltd": "https://mlvltd.com",
  "crawling death": "https://crawlingdeath.com",
  "brut clothing": "https://brut-clothing.com",
  "bram's fruit": "https://bramsfruit.com",
  "mutimer": "https://mutimer.co",
  "patencials": "https://patencials.com",
  "satisfy": "https://satisfyrunning.com",
  "alo yoga": "https://www.aloyoga.com",
  "universal surplus": "https://universal-surplus.com",
  "service works": "https://serviceworks.xyz",
  "destructive": "https://dsrcv.com",
};

const UA = { "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 Safari/605.1.15", accept: "application/json" };
const norm = (s = "") => s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
// Every outside request gets a time limit, so one slow shop can't stall the whole photo search.
export const get = (url, opts = {}) => fetch(url, { ...opts, signal: AbortSignal.timeout(opts.timeout || 12000) });
const abs = (u) => (u?.startsWith("//") ? `https:${u}` : u);

export async function findShopifyImage(store, itemName, colour) {
  const base = SHOPIFY[norm(store)] || SHOPIFY[(store || "").toLowerCase()];
  if (!base) return null;
  const query = itemName.replace(/x\d+$/i, "").replace(/\b(two|2)[- ]pack\b/i, "").trim();
  const res = await get(`${base}/search/suggest.json?q=${encodeURIComponent(query)}&resources[type]=product&resources[limit]=6`, { headers: UA });
  if (!res.ok) return null;
  const products = (await res.json())?.resources?.results?.products || [];
  if (!products.length) return null;
  const c = norm(colour);
  const words = norm(query).split(" ");
  const score = (p) => words.filter((w) => norm(p.title).includes(w)).length + (c && norm(p.title).includes(c) ? 3 : 0);
  const best = [...products].sort((a, b) => score(b) - score(a))[0];

  let image = abs(best.featured_image?.url || best.image);
  try {
    const handle = new URL(best.url, base).pathname.split("/products/")[1]?.split("?")[0];
    const prod = await (await get(`${base}/products/${handle}.js`, { headers: UA })).json();
    const variant = c && prod.variants?.find((v) => (v.options || []).some((o) => norm(o).includes(c) || c.includes(norm(o))));
    image = abs(variant?.featured_image?.src) || abs(prod.featured_image) || image;
  } catch {}
  return image ? { image, title: best.title, url: new URL(best.url, base).href } : null;
}

// Items bought from shops without a public product API (or via marketplaces):
// a product page or direct image for each, matched on a phrase in the item name.
export const KNOWN = [
  ["solo fleece", ["https://static.nike.com/a/images/t_PDP_1728_v1/f_auto,q_auto:eco,u_9ddf04c7-2a9a-4d76-add1-d15af8f0263d,c_scale,fl_relative,w_1.0,h_1.0,fl_layer_apply/9155785d-01e4-440d-8947-8304d6521cbe/M+NK+SOLO+BB+LS+CREW.png"]],
  ["beta jacket", ["https://www.tiso.com/products/arcteryx-beta-jacket-mens-spotlight", "https://appoutdoors.com/products/beta-jacket-m", "https://footprintusa.co/products/arcteryx-mens-beta-jacket-1"]],
  ["gel-ds trainer 14", ["https://www.stadiumgoods.com/products/gel-ds-trainer-14-white-port-royal-221057", "https://images.asics.com/is/image/asics/1203A607_106_SR_RT_GLB?$zoom$", "https://rezetstore.com/en/products/asics-gel-ds-trainer-14-white-port-royal-1203a607-106", "https://www.stadiumgoods.com/products/gel-ds-trainer-14-white-port-royal-221057"]],
  ["bad bunny milan", ["https://clothbase.com/items/fdfebe98_adidas-men-s-x-bad-bunny-milan-tour-merch-t-shirt-in-cream-white_adidas"]],
  ["healthknit", ["https://www.endclothing.com/gb/healthknit-crew-sock-3-pack-191-3577.html"]],
  ["mesh belt", ["https://image.uniqlo.com/UQ/ST3/eu/imagesgoods/470008/item/eugoods_09_470008_3x4.jpg", "https://image.uniqlo.com/UQ/ST3/AsianCommon/imagesgoods/470008/item/goods_09_470008_3x4.jpg", "https://image.uniqlo.com/UQ/ST3/WesternCommon/imagesgoods/470008/item/goods_09_470008.jpg", "https://www.uniqlo.com/uk/en/products/E486183-000/00", "https://www.uniqlo.com/us/en/products/E470008-000/00"]],
  ["wu-tang", ["https://cdn.shopify.com/s/files/1/0659/1168/5316/files/rpbkcuwyp8cggnzrxgbyyn7rqd1k.png", "https://madkicks.com/products/supreme-wu-tang-clan-rza-tee-black", "https://www.stadiumgoods.com/products/wu-tang-clan-rza-tee-fw25-black-178023", "https://www.ebay.co.uk/itm/177592980151"]],
  ["adolescents", ["https://i.ebayimg.com/images/g/u1IAAOSwEwpgWgQ4/s-l1600.jpg", "https://i.ebayimg.com/images/g/lO8AAOSwB5VgWgQl/s-l1600.jpg"]],
  ["heatcrush", ["https://cdn.shopify.com/s/files/1/0075/4617/5546/files/11093-82001_heatcrush-muscle-tee_moonstruck_front.jpg", "https://satisfyrunning.com/products/heatcrush-muscle-tee-moonstruck"]],
  ["chain logo waffle", ["https://cdn.shopify.com/s/files/1/0912/1658/files/CDJULM05.jpg", "https://crawlingdeath.com/products/chain-logo-waffle-black"]],
  ["verse allday", ["https://cdn.shopify.com/s/files/1/0286/9346/3137/files/brown_front_shaped.jpg"]],
  ["initial oversize", ["https://cdn.shopify.com/s/files/1/0181/2235/files/Initial-Oversize-T-Shirt-Camo_INM4164-39_Packshot_01.jpg"]],
  ["archive t-shirt two pack — putty", ["https://power-goods.co/cdn/shop/files/ArchiveTee-Putty-2Pack-1_390ec1b4-1f63-4c13-b066-20d476d38cbb.jpg?width=1080"]],
  ["old school t-shirt", ["https://cdn.shopify.com/s/files/1/0969/6087/2777/files/Old_School_T_Shirt_-_Black.png", "https://www.hereticgoods.com/products/old-school-t-shirt-black"]],
  // Found by hand in the browser (28 Nov) — shop sites that block servers, or no shop link saved.
  ["warpstreme — navy", ["https://images.lululemon.com/is/image/lululemon/LM5AR2S_031382_1"]],
  ["warpstreme — black", ["https://images.lululemon.com/is/image/lululemon/LM5AR2S_0001_1"]],
  ["easyfive loose-straight", ["https://images.lululemon.com/is/image/lululemon/LM5BNRS_072761_1"]],
  ["greensboro straight high stretch jean — olympia", ["https://cdn.shopify.com/s/files/1/0565/1034/9471/files/wrangler-greensboro-olympia-blue-jean-112341419-1339534.jpg"]],
  ["circuit short — espresso", ["https://cdn.shopify.com/s/files/1/2185/2813/files/M6158R_04064_b2_s1_a1_dSU26_m276.png"]],
  ["double take short sleeve — espresso", ["https://cdn.shopify.com/s/files/1/2185/2813/files/M1224R_04064_b1_s1_a3_dSP26_m243.jpg"]],
  ["powell oversized sweatshirt — heather", ["https://cdn.shopify.com/s/files/1/0092/9991/8905/files/POWELL-OS-SWEAT-HEATHER-001_dc4ba76b-3598-4d19-a4a1-86c71a404b9e.jpg"]],
  ["trust issues tee", ["https://cdn.shopify.com/s/files/1/0973/7782/files/C-0226-KT-7926_BLACK11846.jpg"]],
  ["progrid ride 1", ["https://cdn.shopify.com/s/files/1/0631/5514/2847/files/S101807-1010_1.jpg"]],
  ["brick check shell shorts", ["https://imageseu.urbndata.com/is/image/UrbanOutfittersEU/0283688590007_000_a2?$xlarge$&wid=1200"]],
  ["greensboro straight high stretch jean — tobacco ice", ["https://www.jeanscene.co.uk/media/catalog/product/1/1/112377761_2.jpeg"]],
  ["sunrise trucker jacket", ["https://cdn11.bigcommerce.com/s-fp4euyuo86/images/stencil/1280x1280/products/44380/191018/levis-summer-check-sunrise-denim-trucker-jacket-blue-main__65864.1777017602.jpg?c=1"]],
  // Plain black knit gloves — a stand-in shot (Ash's are a generic pair).
  ["touchscreen knit gloves", ["https://image.uniqlo.com/UQ/ST3/WesternCommon/imagesgoods/486210/item/goods_09_486210_3x4.jpg"]],
  ["wharfie beanie", ["https://cdn.shopify.com/s/files/1/0810/9493/4863/files/butter-goods-wharfie-beanie-chocolate-1266150662.jpg"]],
  // Sold out in black online — use the olive product shot and recolour it.
  ["farmer's shirt", ["https://cdn.shopify.com/s/files/1/0850/5409/5694/files/Brams_Fruit_SS2613022_copy_3.webp"], "black"],
];

export function knownLinks(name = "") {
  const n = name.toLowerCase();
  return KNOWN.find(([k]) => n.includes(k))?.[1] || [];
}
export function knownRecolour(name = "") {
  const n = name.toLowerCase();
  return KNOWN.find(([k]) => n.includes(k))?.[2] || null;
}

// Resolve a product page (or image) link to a product image URL.
export async function imageFromLink(link, colour) {
  if (/\.(png|jpe?g|webp|avif)(\?|$)/i.test(link) || /static\.nike\.com|\/is\/image\/|media\.columbia\.com/.test(link)) return link;
  if (link.includes("/search/suggest.json")) {
    try {
      const p = (await (await get(link, { headers: UA })).json())?.resources?.results?.products?.find((x) => !colour || norm(x.title).includes(norm(colour)));
      if (p) return imageFromLink(new URL(p.url, link).href.split("?")[0], colour);
    } catch {}
    return null;
  }
  if (link.includes("/products/")) {
    try {
      const base = link.split("?")[0].replace(/\/$/, "");
      const prod = await (await get(`${base}.js`, { headers: UA })).json();
      const c = norm(colour);
      const variant = c && prod.variants?.find((v) => (v.options || []).some((o) => norm(o).includes(c)));
      const img = abs(variant?.featured_image?.src) || abs(prod.featured_image) || abs(prod.images?.[0]);
      if (img) return img;
    } catch {}
  }
  try {
    const html = await (await get(link, { headers: { "user-agent": UA["user-agent"], accept: "text/html" } })).text();
    return abs(
      html.match(/<meta[^>]+property=["']og:image(?::secure_url)?["'][^>]+content=["']([^"']+)/i)?.[1] ||
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i)?.[1] ||
      html.match(/"image"\s*:\s*\[?\s*"(https:[^"]+)"/)?.[1]
    ) || null;
  } catch {
    return null;
  }
}
