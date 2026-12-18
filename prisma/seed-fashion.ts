import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

const CATEGORIES = [
  ["Sleepwear", "sleepwear"], ["Dresses", "dresses"], ["Shoes", "shoes"],
  ["Bags", "bags"], ["Jeans & Pants", "jeans-pants"], ["Tracksuits & Sets", "tracksuits-sets"],
] as const;

const SHOE_SIZES = ["36", "37", "38", "39", "40", "41"];
const CLOTHES = ["S", "M", "L", "XL"];
const JEANS = ["26", "28", "30", "32"];

// !!! PRICES ARE PLACEHOLDERS - replace with your real ETB prices (Prisma Studio now, admin panel in Stage 5).
const PRODUCTS = [
  { slug: "bear-print-pajama-set", name: "Bear Print Pajama Set (Grey)", cat: "sleepwear", price: 1200, disc: null, stock: 20, sizes: CLOTHES, imgs: ["bear-pajama"], feat: true, nw: true,
    short: "Soft 3-piece lounge set: long pants, shorts and tee with a playful bear print.",
    desc: "A comfortable 3-piece pajama set with long pants, shorts and a short-sleeve tee in a stretchy, breathable fabric. Cute bear-and-blossom print on grey.",
    spec: { Pieces: "3 (tee, shorts, long pants)", Fabric: "Soft stretch knit", Care: "Machine wash cold" } },
  { slug: "panda-print-pajama-set", name: "Panda Print Pajama Set (Pink)", cat: "sleepwear", price: 1400, disc: 1200, stock: 15, sizes: CLOTHES, imgs: ["panda-pajama"], feat: true, nw: false,
    short: "Pink 3-piece pajama set with panda and heart print.",
    desc: "Tee, shorts and long pants in a cheerful pink panda print. Lightweight, stretchy and easy to wash - great for sleep or lazy weekends.",
    spec: { Pieces: "3 (tee, shorts, long pants)", Fabric: "Soft stretch knit", Care: "Machine wash cold" } },
  { slug: "heart-print-pajama-set", name: "Heart Print Pajama Set (Pink)", cat: "sleepwear", price: 1100, disc: null, stock: 18, sizes: CLOTHES, imgs: ["heart-pajama"], feat: false, nw: true,
    short: "Bright pink 3-piece set with a heart print.",
    desc: "A 3-piece set with long pants, shorts and tee in bright pink with a heart pattern. Light, stretchy fabric for all-night comfort.",
    spec: { Pieces: "3 (tee, shorts, long pants)", Fabric: "Soft stretch knit", Care: "Machine wash cold" } },
  { slug: "white-tiered-maxi-dress", name: "White Tiered Maxi Dress", cat: "dresses", price: 2800, disc: 2400, stock: 10, sizes: ["S", "M", "L"], imgs: ["white-maxi-dress"], feat: true, nw: true,
    short: "Flowing white tiered maxi dress with puff sleeves and tie belt.",
    desc: "An elegant white maxi dress with a sweetheart neckline, puff sleeves, a gathered tiered skirt and a matching tie belt. Perfect for church, weddings and holidays.",
    spec: { Length: "Maxi", Sleeves: "Short puff", Closure: "Back zip", Care: "Gentle wash, cool iron" } },
  { slug: "faux-fur-slide-slippers", name: "Faux Fur Slide Slippers (Camel)", cat: "shoes", price: 900, disc: null, stock: 0, sizes: SHOE_SIZES, imgs: ["fur-slippers"], feat: false, nw: false,
    short: "Warm, fluffy faux fur slippers.",
    desc: "Cosy camel faux fur slide slippers with a soft padded sole. Warm indoors on cold mornings.",
    spec: { Material: "Faux fur", Sole: "Soft padded", Colour: "Camel" } },
  { slug: "platform-sneakers-white-navy", name: "Platform Sneakers (White/Navy)", cat: "shoes", price: 2600, disc: null, stock: 12, sizes: SHOE_SIZES, imgs: ["platform-sneakers"], feat: true, nw: true,
    short: "Chunky platform lace-up sneakers in white with navy print.",
    desc: "Stylish platform sneakers in white faux leather with navy panels and a star-and-flower print. Comfortable cushioned sole.",
    spec: { Upper: "Faux leather", Sole: "Rubber platform", Closure: "Lace-up" } },
  { slug: "classic-lace-up-sneakers-beige", name: "Classic Lace-up Sneakers (Beige)", cat: "shoes", price: 2400, disc: null, stock: 14, sizes: SHOE_SIZES, imgs: ["beige-sneakers"], feat: false, nw: true,
    short: "Retro low-profile sneakers in beige and tan.",
    desc: "Retro-inspired low-top sneakers in beige and tan with stitched panels and a gum-style sole. Easy to wear with jeans or dresses.",
    spec: { Upper: "Faux leather", Sole: "Rubber gum sole", Closure: "Lace-up" } },
  { slug: "retro-running-trainers-white-silver", name: "Retro Running Trainers (White/Silver)", cat: "shoes", price: 3200, disc: 2800, stock: 9, sizes: SHOE_SIZES, imgs: ["retro-trainers"], feat: true, nw: false,
    short: "Chunky retro trainers in white, silver and navy.",
    desc: "Breathable mesh and synthetic trainers with silver overlays, navy accents and a cushioned sole. Comfortable for daily wear.",
    spec: { Upper: "Mesh + synthetic", Sole: "Cushioned rubber", Closure: "Lace-up" } },
  { slug: "gold-buckle-slide-sandals", name: "Gold Buckle Slide Sandals", cat: "shoes", price: 1300, disc: null, stock: 3, sizes: ["36", "37", "38", "39", "40"], imgs: ["buckle-slides"], feat: false, nw: true,
    short: "Black slide sandals with patterned straps and gold buckles.",
    desc: "Two-strap slide sandals with patterned fabric straps, gold-tone buckles and a cushioned black footbed.",
    spec: { Straps: "Patterned fabric", Hardware: "Gold-tone", Sole: "Cushioned footbed" } },
  { slug: "navy-tote-bag-with-charm", name: "Navy Tote Bag with Plush Charm", cat: "bags", price: 1800, disc: 1500, stock: 16, sizes: [], imgs: ["navy-tote-1", "navy-tote-2"], feat: true, nw: true,
    short: "Roomy navy shoulder tote with front pocket and cute plush charm.",
    desc: "A spacious navy tote with long shoulder handles, a zip top, a front pocket and a fluffy plush charm. Fits your daily essentials and a laptop.",
    spec: { Colour: "Navy blue", Closure: "Zip top", Pockets: "Front pocket + inner", Extras: "Plush keychain charm" } },
  { slug: "white-zip-hoodie-tracksuit-set", name: "White Zip Hoodie Tracksuit Set", cat: "tracksuits-sets", price: 3500, disc: 3000, stock: 8, sizes: ["S", "M", "L"], imgs: ["white-tracksuit"], feat: true, nw: true,
    short: "3-piece set: cropped zip hoodie, crop top and wide-leg joggers.",
    desc: "A sporty 3-piece set in white with black piping: cropped zip-up hoodie, matching crop top and relaxed wide-leg joggers with drawstring waist.",
    spec: { Pieces: "3 (hoodie, top, pants)", Fabric: "Cotton blend fleece", Fit: "Cropped / relaxed" } },
  { slug: "wide-leg-jeans-dark-blue", name: "High-Waist Wide-Leg Jeans (Dark Blue)", cat: "jeans-pants", price: 2200, disc: null, stock: 14, sizes: JEANS, imgs: ["jeans-blue"], feat: false, nw: false,
    short: "High-rise wide-leg stretch denim in dark blue.",
    desc: "Flattering high-waist wide-leg jeans in dark blue stretch denim with a button-and-zip fly and five pockets.",
    spec: { Rise: "High", Fit: "Wide leg", Fabric: "Stretch denim", Colour: "Dark blue" } },
  { slug: "wide-leg-jeans-black", name: "High-Waist Wide-Leg Jeans (Black)", cat: "jeans-pants", price: 2200, disc: null, stock: 13, sizes: JEANS, imgs: ["jeans-black"], feat: false, nw: true,
    short: "High-rise wide-leg stretch denim in black.",
    desc: "Versatile black high-waist wide-leg jeans in stretch denim. Dress up or down.",
    spec: { Rise: "High", Fit: "Wide leg", Fabric: "Stretch denim", Colour: "Black" } },
];

const OLD_SAMPLE_SLUGS = [
  "wireless-bluetooth-headphones", "smart-watch-series-x", "power-bank-20000", "mens-leather-jacket",
  "habesha-kemis-womens", "jebena-coffee-set", "memory-foam-pillow-2pack", "shea-butter-gift-set",
];

async function main() {
  // Remove the Stage-1 demo products (only those never ordered).
  for (const slug of OLD_SAMPLE_SLUGS) {
    const p = await db.product.findUnique({ where: { slug }, include: { _count: { select: { orderItems: true } } } });
    if (p && p._count.orderItems === 0) await db.product.delete({ where: { id: p.id } });
  }

  const catIds: Record<string, string> = {};
  for (const [i, [name, slug]] of CATEGORIES.entries()) {
    const c = await db.category.upsert({ where: { slug }, update: { name, sortOrder: i }, create: { name, slug, sortOrder: i } });
    catIds[slug] = c.id;
  }
  const keep = CATEGORIES.map(([, s]) => s);
  const stale = await db.category.findMany({ where: { slug: { notIn: keep } }, include: { _count: { select: { products: true } } } });
  for (const c of stale) if (c._count.products === 0) await db.category.delete({ where: { id: c.id } });

  for (const p of PRODUCTS) {
    const exists = await db.product.findUnique({ where: { slug: p.slug } });
    if (exists) continue;
    const created = await db.product.create({
      data: {
        name: p.name, slug: p.slug, shortDesc: p.short, description: p.desc, specifications: p.spec,
        priceEtb: p.price, discountEtb: p.disc ?? undefined, sku: `BF-${p.slug.toUpperCase().replace(/-/g, "").slice(0, 10)}`,
        stock: p.stock, sizes: p.sizes, isFeatured: p.feat, isNewArrival: p.nw, categoryId: catIds[p.cat],
        images: { create: p.imgs.map((img, i) => ({ url: `/products/${img}.jpg`, alt: p.name, sortOrder: i })) },
      },
    });
    if (p.stock > 0) {
      await db.inventoryTransaction.create({ data: { productId: created.id, type: "STOCK_IN", quantity: p.stock, stockAfter: p.stock, reason: "Initial stock" } });
    }
  }

  for (const [key, value] of Object.entries({
    siteName: "Bloom Fashion",
    siteDescription: "Trendy women's fashion, shoes and bags delivered across Ethiopia",
  })) {
    await db.siteSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
  }
  console.log("Fashion catalog seeded.");
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => db.$disconnect());
