import { z } from "zod";
import { audit } from "@/lib/audit";
import { adminOrNull } from "@/lib/auth-api";
import { buildPdf } from "@/lib/export-pdf";
import { buildXlsx } from "@/lib/export-xlsx";
import { clientIp, fail } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { buildReport } from "@/lib/reports";
import { fileSafe } from "@/lib/report-utils";

const schema = z.object({
  type: z.enum(["sales", "best_sellers", "inventory", "customers", "orders", "payments"]),
  format: z.enum(["xlsx", "pdf"]),
  period: z.enum(["day", "week", "month", "year"]).optional(),
  mode: z.enum(["LIVE", "DEMO"]).default("LIVE"),
  from: z.string().optional(), to: z.string().optional(),
});

export async function GET(req: Request) {
  const admin = await adminOrNull();
  if (!admin) return fail("Not authorized.", 403);
  if (!(await rateLimit(`report:${admin.id}`, 20, 10 * 60 * 1000))) return fail("Too many exports. Please wait a few minutes.", 429);
  const parsed = schema.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) return fail("Invalid report request.", 400);
  const { format, ...opts } = parsed.data;

  try {
    const report = await buildReport(opts.type, opts);
    const name = fileSafe(`${report.title}-${new Date().toISOString().slice(0, 10)}`);
    // Exports can contain customer data, so every download is audited.
    await audit("report.export", { actorId: admin.id, ip: clientIp(req), meta: { type: opts.type, format, mode: opts.mode, rows: report.rows.length } });
    const body = format === "xlsx" ? new Uint8Array(await buildXlsx(report)) : await buildPdf(report);
    return new Response(body as BodyInit, {
      headers: {
        "Content-Type": format === "xlsx" ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" : "application/pdf",
        "Content-Disposition": `attachment; filename="${name}.${format}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    console.error("report export failed", e);
    return fail("Could not generate the report.", 500);
  }
}
