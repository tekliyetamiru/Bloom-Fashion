import { PrismaClient, RoleName } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

async function main() {
  // Roles
  for (const name of Object.values(RoleName)) {
    await db.role.upsert({ where: { name }, update: {}, create: { name } });
  }
  const superRole = await db.role.findUniqueOrThrow({ where: { name: "SUPER_ADMIN" } });

  // Admin user
  const email = process.env.SEED_ADMIN_EMAIL!;
  const password = process.env.SEED_ADMIN_PASSWORD!;
  if (!email || !password) throw new Error("Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in .env");
  await db.user.upsert({
    where: { email },
    update: {},
    create: {
      email, fullName: "Store Administrator", roleId: superRole.id,
      passwordHash: await bcrypt.hash(password, 12), emailVerifiedAt: new Date(),
    },
  });

  // Delivery zones
  const zones = [
    ["Addis Ababa", 100, 1], ["Adama (Nazret)", 150, 2], ["Bishoftu (Debre Zeit)", 150, 2],
    ["Hawassa", 250, 3], ["Bahir Dar", 300, 3], ["Dire Dawa", 300, 3], ["Mekelle", 350, 4],
  ] as const;
  for (const [name, fee, days] of zones) {
    await db.deliveryZone.upsert({ where: { name }, update: {}, create: { name, feeEtb: fee, estimatedDays: days } });
  }

  // Categories
  const cats = [
    ["Electronics", "electronics"], ["Fashion", "fashion"], ["Home & Living", "home-living"],
    ["Beauty & Care", "beauty-care"], ["Traditional Crafts", "traditional-crafts"],
  ];
  for (const [i, [name, slug]] of cats.entries()) {
    await db.category.upsert({ where: { slug }, update: {}, create: { name, slug, sortOrder: i } });
  }
  const cat = async (slug: string) => (await db.category.findUniqueOrThrow({ where: { slug } })).id;

  // Products (images added later via Cloudinary admin upload)
  const products = [
    { name: "Wireless Bluetooth Headphones", slug: "wireless-bluetooth-headphones", c: "electronics", price: 3200, disc: 2750, stock: 25, feat: true, nw: true, desc: "Over-ear headphones with 30-hour battery and active noise reduction.", spec: { Battery: "30 hours", Connectivity: "Bluetooth 5.3", Weight: "250 g" } },
    { name: "Smart Watch Series X", slug: "smart-watch-series-x", c: "electronics", price: 5800, disc: null, stock: 12, feat: true, nw: false, desc: "Fitness tracking, heart-rate monitor and notifications.", spec: { Display: "1.6\" AMOLED", Battery: "7 days", Water: "5 ATM" } },
    { name: "Portable Power Bank 20,000mAh", slug: "power-bank-20000", c: "electronics", price: 1800, disc: 1550, stock: 3, feat: false, nw: true, desc: "Fast-charging power bank with dual USB output.", spec: { Capacity: "20,000 mAh", Ports: "2x USB-A, 1x USB-C" } },
    { name: "Men's Leather Jacket", slug: "mens-leather-jacket", c: "fashion", price: 6500, disc: 5500, stock: 8, feat: true, nw: false, desc: "Genuine leather jacket with a classic fit.", spec: { Material: "Genuine leather", Sizes: "M, L, XL" } },
    { name: "Habesha Kemis (Women's)", slug: "habesha-kemis-womens", c: "traditional-crafts", price: 4800, disc: null, stock: 10, feat: true, nw: true, desc: "Hand-woven cotton dress with traditional tibeb embroidery.", spec: { Material: "Hand-woven cotton", Care: "Hand wash" } },
    { name: "Ethiopian Coffee Set (Jebena)", slug: "jebena-coffee-set", c: "traditional-crafts", price: 2200, disc: 1950, stock: 0, feat: false, nw: false, desc: "Clay jebena with six cups and a serving tray.", spec: { Includes: "Jebena, 6 cups, tray" } },
    { name: "Memory Foam Pillow (2-pack)", slug: "memory-foam-pillow-2pack", c: "home-living", price: 2400, disc: null, stock: 40, feat: false, nw: false, desc: "Ergonomic memory foam pillows for restful sleep.", spec: { Size: "60 x 40 cm" } },
    { name: "Shea Butter Skin Care Gift Set", slug: "shea-butter-gift-set", c: "beauty-care", price: 1500, disc: 1200, stock: 30, feat: true, nw: true, desc: "Natural moisturising set: body butter, lip balm and hand cream.", spec: { Contents: "3 items" } },
  ];
  for (const p of products) {
    const exists = await db.product.findUnique({ where: { slug: p.slug } });
    if (exists) continue;
    const created = await db.product.create({
      data: {
        name: p.name, slug: p.slug, shortDesc: p.desc.slice(0, 80), description: p.desc,
        specifications: p.spec, priceEtb: p.price, discountEtb: p.disc ?? undefined,
        sku: `SKU-${p.slug.toUpperCase().slice(0, 12)}`, stock: p.stock,
        isFeatured: p.feat, isNewArrival: p.nw, categoryId: await cat(p.c),
      },
    });
    await db.inventoryTransaction.create({
      data: { productId: created.id, type: "STOCK_IN", quantity: p.stock, stockAfter: p.stock, reason: "Initial seed stock" },
    });
  }

  // Coupon
  await db.coupon.upsert({
    where: { code: "WELCOME10" }, update: {},
    create: { code: "WELCOME10", description: "10% off your first order", type: "PERCENT", value: 10, minOrderEtb: 1000, maxDiscountEtb: 1000 },
  });

  // Payment modes (secrets stay in env vars)
  await db.paymentConfiguration.upsert({ where: { mode: "DEMO" }, update: {}, create: { mode: "DEMO", isEnabled: true, displayName: "Chapa Demo Payment" } });
  await db.paymentConfiguration.upsert({ where: { mode: "LIVE" }, update: {}, create: { mode: "LIVE", isEnabled: false, displayName: "Pay with Chapa" } });

  // Site settings
  const settings: Record<string, string> = {
    siteName: "Habesha Gold Shop", siteDescription: "Premium products delivered across Ethiopia",
    telegramLink: "https://t.me/your_support_username", contactPhone: "+251900000000",
    contactEmail: "support@example.com", defaultPaymentMode: "DEMO",
  };
  for (const [key, value] of Object.entries(settings)) {
    await db.siteSetting.upsert({ where: { key }, update: {}, create: { key, value } });
  }
  console.log("Seed complete.");
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => db.$disconnect());
