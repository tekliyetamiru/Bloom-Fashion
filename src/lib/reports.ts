import { db } from "./db";
import { num } from "./pricing";
import { type Period, dayKey, parseRange, periodKey } from "./report-utils";

export type ReportType = "sales" | "best_sellers" | "inventory" | "customers" | "orders" | "payments";
export type Cell = string | number | null;
export interface Col { key: string; label: string; kind?: "text" | "int" | "money" }
export interface Report { title: string; subtitle: string; columns: Col[]; rows: Record<string, Cell>[]; totals?: Record<string, Cell> }
export interface ReportOpts { from?: string | null; to?: string | null; period?: Period; mode: "LIVE" | "DEMO" }

const r2 = (n: number) => Math.round(n * 100) / 100;
const PERIOD_LABEL: Record<Period, string> = { day: "Daily", week: "Weekly", month: "Monthly", year: "Yearly" };

export async function buildReport(type: ReportType, o: ReportOpts): Promise<Report> {
  const { start, end } = parseRange(o.from, o.to);
  const range = `${dayKey(start)} to ${dayKey(end)}`;
  const modeNote = o.mode === "DEMO" ? " · DEMO (test) payments" : " · Live payments";

  if (type === "sales") {
    const period = o.period ?? "day";
    const pays = await db.payment.findMany({ where: { mode: o.mode, status: "SUCCESS", verifiedAt: { gte: start, lte: end } }, select: { amountEtb: true, verifiedAt: true }, take: 20000 });
    const map = new Map<string, { n: number; sum: number }>();
    for (const p of pays) {
      const k = periodKey(p.verifiedAt!, period); const e = map.get(k) ?? { n: 0, sum: 0 };
      e.n++; e.sum += num(p.amountEtb); map.set(k, e);
    }
    const rows = [...map].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => ({ period: k, orders: v.n, revenue: r2(v.sum), average: r2(v.sum / v.n) }));
    const total = rows.reduce((s, r) => s + r.revenue, 0), count = rows.reduce((s, r) => s + r.orders, 0);
    return {
      title: `${PERIOD_LABEL[period]} sales`, subtitle: range + modeNote,
      columns: [{ key: "period", label: "Period" }, { key: "orders", label: "Paid orders", kind: "int" }, { key: "revenue", label: "Revenue (ETB)", kind: "money" }, { key: "average", label: "Avg order (ETB)", kind: "money" }],
      rows, totals: { period: "TOTAL", orders: count, revenue: r2(total), average: count ? r2(total / count) : 0 },
    };
  }

  if (type === "best_sellers") {
    const items = await db.orderItem.findMany({
      where: { order: { createdAt: { gte: start, lte: end }, status: { not: "CANCELLED" }, payments: { some: { status: "SUCCESS", mode: o.mode } } } },
      select: { productId: true, nameSnapshot: true, quantity: true, unitPriceEtb: true, orderId: true }, take: 50000,
    });
    const map = new Map<string, { name: string; units: number; revenue: number; orders: Set<string> }>();
    for (const i of items) {
      const e = map.get(i.productId) ?? { name: i.nameSnapshot, units: 0, revenue: 0, orders: new Set<string>() };
      e.units += i.quantity; e.revenue += num(i.unitPriceEtb) * i.quantity; e.orders.add(i.orderId); map.set(i.productId, e);
    }
    const rows = [...map.values()].sort((a, b) => b.units - a.units).slice(0, 100).map((e, i) => ({ rank: i + 1, product: e.name, units: e.units, orders: e.orders.size, revenue: r2(e.revenue) }));
    return {
      title: "Best-selling products", subtitle: range + modeNote,
      columns: [{ key: "rank", label: "#", kind: "int" }, { key: "product", label: "Product" }, { key: "units", label: "Units sold", kind: "int" }, { key: "orders", label: "Orders", kind: "int" }, { key: "revenue", label: "Revenue (ETB)", kind: "money" }],
      rows, totals: { rank: null, product: "TOTAL", units: rows.reduce((s, r) => s + r.units, 0), orders: null, revenue: r2(rows.reduce((s, r) => s + r.revenue, 0)) },
    };
  }

  if (type === "inventory") {
    const ps = await db.product.findMany({ orderBy: [{ stock: "asc" }, { name: "asc" }], include: { category: { select: { name: true } } } });
    const rows = ps.map((p) => ({
      product: p.name, sku: p.sku, category: p.category.name, stock: p.stock, alert: p.lowStockLevel,
      status: p.stock === 0 ? "Out of stock" : p.stock <= p.lowStockLevel ? "Low" : "OK", visible: p.isActive ? "Yes" : "No",
      value: r2(p.stock * num(p.discountEtb ?? p.priceEtb)),
    }));
    return {
      title: "Product inventory", subtitle: `Snapshot at ${dayKey(new Date())}`,
      columns: [{ key: "product", label: "Product" }, { key: "sku", label: "SKU" }, { key: "category", label: "Category" }, { key: "stock", label: "In stock", kind: "int" }, { key: "alert", label: "Alert at", kind: "int" }, { key: "status", label: "Status" }, { key: "visible", label: "Visible" }, { key: "value", label: "Stock value (ETB)", kind: "money" }],
      rows, totals: { product: "TOTAL", sku: null, category: null, stock: rows.reduce((s, r) => s + r.stock, 0), alert: null, status: null, visible: null, value: r2(rows.reduce((s, r) => s + r.value, 0)) },
    };
  }

  if (type === "customers") {
    const users = await db.user.findMany({
      where: { role: { name: "CUSTOMER" }, orders: { some: { createdAt: { gte: start, lte: end } } } }, take: 2000,
      select: { fullName: true, email: true, phone: true, createdAt: true, orders: { where: { createdAt: { gte: start, lte: end } }, select: { totalEtb: true, status: true, createdAt: true, payments: { where: { status: "SUCCESS", mode: o.mode }, select: { id: true } } } } },
    });
    const rows = users.map((u) => {
      const live = u.orders.filter((x) => x.status !== "CANCELLED");
      const spent = live.filter((x) => x.payments.length > 0).reduce((s, x) => s + num(x.totalEtb), 0);
      const last = u.orders.reduce((m, x) => (x.createdAt > m ? x.createdAt : m), u.orders[0].createdAt);
      return { customer: u.fullName, email: u.email, phone: u.phone, joined: dayKey(u.createdAt), orders: live.length, spent: r2(spent), last: dayKey(last) };
    }).sort((a, b) => b.spent - a.spent);
    return {
      title: "Customer activity", subtitle: range + modeNote,
      columns: [{ key: "customer", label: "Customer" }, { key: "email", label: "Email" }, { key: "phone", label: "Phone" }, { key: "joined", label: "Joined" }, { key: "orders", label: "Orders", kind: "int" }, { key: "spent", label: "Paid (ETB)", kind: "money" }, { key: "last", label: "Last order" }],
      rows, totals: { customer: "TOTAL", email: null, phone: null, joined: null, orders: rows.reduce((s, r) => s + r.orders, 0), spent: r2(rows.reduce((s, r) => s + r.spent, 0)), last: null },
    };
  }

  if (type === "orders") {
    const g = await db.order.groupBy({ by: ["status"], where: { createdAt: { gte: start, lte: end } }, _count: { _all: true }, _sum: { totalEtb: true } });
    const all = g.reduce((s, x) => s + x._count._all, 0);
    const order = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];
    const rows = order.map((s) => { const x = g.find((y) => y.status === s); const n = x?._count._all ?? 0; return { status: s, orders: n, share: all ? r2((n / all) * 100) : 0, value: r2(num(x?._sum.totalEtb)) }; });
    return {
      title: "Order statistics", subtitle: range,
      columns: [{ key: "status", label: "Status" }, { key: "orders", label: "Orders", kind: "int" }, { key: "share", label: "Share (%)", kind: "money" }, { key: "value", label: "Order value (ETB)", kind: "money" }],
      rows, totals: { status: "TOTAL", orders: all, share: all ? 100 : 0, value: r2(rows.reduce((s, r) => s + r.value, 0)) },
    };
  }

  // payments
  const ps = await db.payment.findMany({ where: { mode: o.mode, createdAt: { gte: start, lte: end } }, orderBy: { createdAt: "desc" }, take: 5000, include: { order: { select: { orderNumber: true, shipName: true } } } });
  const rows = ps.map((p) => ({ date: `${dayKey(p.createdAt)} ${p.createdAt.toLocaleTimeString("en-GB", { timeZone: "Africa/Addis_Ababa", hour: "2-digit", minute: "2-digit" })}`, order: p.order.orderNumber, customer: p.order.shipName, status: p.status, amount: num(p.amountEtb), txRef: p.txRef, chapaRef: p.chapaRef }));
  return {
    title: "Payment transactions", subtitle: range + modeNote,
    columns: [{ key: "date", label: "Date" }, { key: "order", label: "Order" }, { key: "customer", label: "Customer" }, { key: "status", label: "Status" }, { key: "amount", label: "Amount (ETB)", kind: "money" }, { key: "txRef", label: "Reference" }, { key: "chapaRef", label: "Chapa ref" }],
    rows, totals: { date: "SUCCESSFUL TOTAL", order: null, customer: null, status: null, amount: r2(rows.filter((r) => r.status === "SUCCESS").reduce((s, r) => s + r.amount, 0)), txRef: null, chapaRef: null },
  };
}
