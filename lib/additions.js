// Second inbox sweep (28 Nov 2026): orders the first import missed, and things that went back.
// Applied once from the Wardrobe tab ("Sync missed orders"); safe to re-run — it skips anything already there.

const CDN = "https://cdn.shopify.com/s/files/1";

export const MISSED = [
  // Lululemon — 1 & 5 Oct
  { id: "lulu-abc-navy", name: "ABC Classic-Fit Trouser 30L Warpstreme — Navy", brand: "lululemon", size: "34", part: "lowerbody", boughtOn: "2026-10-01",
    links: ["https://shop.lululemon.com/p/abc-classic-fit-trouser-30-warpstreme/hza1q3w8z1?color=31382"] },
  { id: "lulu-abc-black", name: "ABC Classic-Fit Trouser 30L Warpstreme — Black", brand: "lululemon", size: "34", part: "lowerbody", boughtOn: "2026-10-01",
    links: ["https://shop.lululemon.com/p/abc-classic-fit-trouser-30-warpstreme/hza1q3w8z1?color=0001"] },
  { id: "lulu-easyfive-brown", name: "EasyFive Loose-Straight Pant 30L — Brown", brand: "lululemon", size: "33", part: "lowerbody", boughtOn: "2026-10-05",
    links: ["https://shop.lululemon.com/p/easyfive-loose-straight-pant-30l/dfao6xox1b?color=72761"] },
  // Wrangler — 26 Nov (final sale)
  { id: "wrangler-greensboro-olympia", name: "Greensboro Straight High Stretch Jean — Olympia", brand: "Wrangler", size: "34 x 32", part: "lowerbody", boughtOn: "2026-11-26",
    links: ["https://www.hughmcelvannamenswear.com/products/wrangler-greensboro-olympia-jean-112341419", "https://www.zalando.ie/wrangler-greensboro-straight-leg-jeans-olympia-wr122g02y-k61.html"] },
  { id: "wrangler-greensboro-tobacco-ice", name: "Greensboro Straight High Stretch Jean — Tobacco Ice", brand: "Wrangler", size: "34 x 30", part: "lowerbody", boughtOn: "2026-11-26", links: [] },
  // BRUT — 25 Oct
  { id: "brut-ls-pocket-black", name: "The Best Long-Sleeve Pocket Tee — Black", brand: "BRUT Clothing", size: "L", part: "upperbody", boughtOn: "2026-10-25",
    links: [`${CDN}/0604/6023/6981/files/LONG_SLEEVE_POCKET_TEE-13_5a332d9e-46a7-49be-b229-372c795b623b.webp`] },
  { id: "brut-ls-pocket-brown", name: "The Best Long-Sleeve Pocket Tee — Brown", brand: "BRUT Clothing", size: "L", part: "upperbody", boughtOn: "2026-10-25",
    links: [`${CDN}/0604/6023/6981/files/LONG_SLEEVE_POCKET_TEE-1_e3f282f3-0c82-4e42-8370-cae5f5387200.webp`] },
  // Universal Surplus — 12 Sep
  { id: "us-m65-fishtail-parka", name: "M-65 Fishtail Parka — Olive Green", brand: "Universal Surplus", size: "M", part: "wholebody_up", boughtOn: "2026-09-12",
    links: [`${CDN}/0712/5080/5023/files/universalsurplusm65fishtailparka-1_149638da-ec7b-4431-a848-af6a60cad3a8.jpg`] },
  { id: "us-swedish-army-polo", name: "Swedish Army Green Polo Shirt", brand: "Universal Surplus", size: "M", part: "upperbody", boughtOn: "2026-09-12",
    links: [`${CDN}/0712/5080/5023/files/SWEDISH_ARMY_GREEN_POLO_PACKSHOT_fe2e19b0-2e97-4d4d-adcd-c99c932dd150.jpg`] },
  // Levi's — 21 Aug
  { id: "levis-sunrise-trucker", name: "Sunrise Trucker Jacket", brand: "Levi's", size: "M", part: "wholebody_up", boughtOn: "2026-08-21",
    links: ["https://www.levi.com/GB/en_GB/p/A48200027"] },
  // Service Works — 12 Sep (XS exchanged for another size)
  { id: "sw-chef-pants-navy", name: "Classic Chef Pants — Dark Navy", brand: "Service Works", size: "exchanged from XS", part: "lowerbody", boughtOn: "2026-09-12",
    links: [`${CDN}/0301/2031/2916/files/SW001-ChefPants-Canvas-DarkNavy-1.jpg`] },
  // Destructive — July (Uniform shirt went back)
  { id: "dsrcv-cropped-white-pin", name: "Cropped Shirt — White Pinstripe", brand: "Destructive", size: "M", part: "upperbody", boughtOn: "2026-07-22",
    links: [`${CDN}/1220/0456/files/cropped-shirt-white-pinstripe-destructive-6566768.jpg`] },
  { id: "dsrcv-cropped-bone-pin", name: "Cropped Shirt — Bone Pinstripe", brand: "Destructive", size: "M", part: "upperbody", boughtOn: "2026-07-22",
    links: [`${CDN}/1220/0456/files/cropped-shirt-bone-pinstripe-destructive-6655686.jpg`] },
  // Patencials — Sep (white tee was out of stock)
  { id: "pat-cutoff-black", name: "Athletic Star Cut-Off — Black", brand: "Patencials", size: "M", part: "upperbody", boughtOn: "2026-09-20",
    links: [`${CDN}/0848/5974/8695/files/COREMOCKUPS-2026-07-27T173532.787.png`] },
  { id: "pat-cutoff-white", name: "Athletic Star Cut-Off — White", brand: "Patencials", size: "M", part: "upperbody", boughtOn: "2026-09-20",
    links: [`${CDN}/0848/5974/8695/files/COREMOCKUPS-2026-07-27T174558.829.png`] },
  // Snow Peak via WildBounds — 8 Oct
  { id: "snowpeak-knit-cap-black", name: "New Standard Knit Cap — Black", brand: "Snow Peak", size: "One Size", part: "accessories_up", boughtOn: "2026-10-08",
    links: [`${CDN}/1482/7698/files/snow-peak-new-standard-knit-cap-beanies-one-size-black-nsd-ac-25au00300019-1257486940.jpg`] },
  // Alo — Aug (Conquer tee went back); Double Take bought in-store in LA
  { id: "alo-circuit-short-espresso", name: "5\" Circuit Short — Espresso", brand: "Alo Yoga", size: "M", part: "lowerbody", boughtOn: "2026-08-02",
    links: ["https://www.aloyoga.com/en-gb/products/m6077r-5-circuit-short-espresso"] },
  { id: "alo-double-take-ss-espresso", name: "Double Take Short Sleeve — Espresso", brand: "Alo Yoga", size: "M", part: "upperbody", boughtOn: "2026-08-25",
    links: ["https://www.aloyoga.com/en-gb/products/m1219r-double-take-short-sleeve-espresso"] },
  // Urban Outfitters — 27 Jul
  { id: "uo-gramicci-brick-check-shorts", name: "Gramicci Brick Check Shell Shorts", brand: "Gramicci", size: "S", part: "lowerbody", boughtOn: "2026-07-27", links: [] },
  // Third pass (28 Nov): Shopify stores behind generic senders, Amazon, and brand sites
  { id: "columbia-hunter-arch-shirt-jacket", name: "Hunter Arch Shirt Jacket", brand: "Columbia", size: "", part: "wholebody_up", boughtOn: "2026-11-22",
    links: ["https://media.columbia.com/i/columbia/2173651_465_f_om"] },
  { id: "patagonia-fjord-flannel-deer-brown", name: "Fjord Flannel Shirt — Catch / Deer Brown", brand: "Patagonia", size: "L", part: "wholebody_up", boughtOn: "2026-10-16",
    links: ["https://cdn.shopify.com/s/files/1/0781/4044/0901/files/patagonia-mens-fjord-flannel-shirt-catch-deer-brown.jpg"] },
  { id: "parlez-powell-heather-m", name: "Powell Oversized Sweatshirt — Heather", brand: "Parlez", size: "M", part: "upperbody", boughtOn: "2026-10-14", links: [] },
  { id: "akog-voo-tee-white", name: "AKOG x VOO Store T-Shirt — White", brand: "A Kind of Guise", size: "L", part: "upperbody", boughtOn: "2026-08-17",
    links: [`${CDN}/0597/9989/6125/files/AKINDOFGUISE_SS26_KENYA_T-SHIRT_02_0103.jpg`] },
  { id: "ovo-trust-issues-tee-black", name: "Trust Issues Tee — Black", brand: "October's Very Own", size: "M", part: "upperbody", boughtOn: "2026-07-31", links: [] },
  { id: "saucony-progrid-ride-1-white", name: "ProGrid Ride 1 — White / Buttercup", brand: "Saucony", size: "US 7.5", part: "shoes", boughtOn: "2026-08-10", links: [] },
  { id: "adidas-squadra25-polo-grey", name: "Squadra25 Cotton Polo — Team Light Grey / White", brand: "adidas", size: "L", part: "upperbody", boughtOn: "2026-07-07", links: [] },
  { id: "amz-linen-henley-ss-white", name: "Short-Sleeve Linen Henley Shirt — White", brand: "", size: "", part: "upperbody", boughtOn: "2026-08-29", links: [] },
  { id: "lee-extreme-comfort-cargo-black", name: "Extreme Comfort Cargo Pant — Black", brand: "Lee", size: "34 x 32", part: "lowerbody", boughtOn: "2026-07-28", links: [] },
  { id: "amz-black-cargo-trousers", name: "Relaxed Cargo Trousers — Black", brand: "", size: "L", part: "lowerbody", boughtOn: "2026-08-18", links: [] },
  { id: "hisdern-linen-trousers-black", name: "Linen Trousers — Black", brand: "HISDERN", size: "L", part: "lowerbody", boughtOn: "2026-06-19", links: [] },
  { id: "maikun-leather-belt-black", name: "Leather Belt — Black", brand: "maikun", size: "", part: "accessories_up", boughtOn: "2026-10-01", links: [] },
  { id: "amz-knit-gloves-black", name: "Touchscreen Knit Gloves — Black", brand: "", size: "M", part: "accessories_up", boughtOn: "2026-11-14", links: [] },
];

// Gone from the wardrobe: returned for a refund, or sold on Vinted.
// Every word in `all` must appear (as a whole word) in "brand name"; `size` must match when given.
// Items this sweep adds itself are never touched.
export const RETURNED = [
  { all: ["heatcrush"], why: "Returned to Satisfy (refund approved Aug)" },
  { all: ["rise", "trousers"], why: "Returned to Parlez (refunded 17 Nov)" },
  { all: ["powell"], size: "L", why: "Returned to Parlez for the M (refunded 26 Oct)" },
  { all: ["levi's", "trucker", "black"], size: "S", why: "Sold on Vinted (Nov)" },
  { all: ["wax", "quilted", "overshirt"], why: "Sold on Vinted (Nov)" },
  { all: ["wax", "textured", "check"], why: "Sold on Vinted (Oct)" },
  { all: ["247", "london"], why: "Sold on Vinted" },
  { all: ["247", "manchester"], why: "Sold on Vinted (Oct)" },
  { all: ["247", "la"], why: "Sold on Vinted (Oct)" },
  { all: ["service works", "leopard"], why: "Sold on Vinted (Oct)" },
  { all: ["service works", "camo"], why: "Sold on Vinted (Oct)" },
  { all: ["universal works", "chino"], why: "Sold on Vinted (Oct)" },
];

const norm = (x) => String(x || "").toLowerCase().replace(/[’']/g, "'");
const esc = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export function returnRule(item) {
  if (MISSED.some((m) => m.id === item.id)) return null;
  const text = norm(`${item.brand || ""} ${item.name || ""}`);
  return RETURNED.find((r) =>
    r.all.every((w) => new RegExp(`(^|[^a-z0-9])${esc(norm(w))}($|[^a-z0-9])`).test(text)) &&
    (!r.size || norm(item.size).replace(/\s/g, "") === norm(r.size).replace(/\s/g, ""))
  ) || null;
}
