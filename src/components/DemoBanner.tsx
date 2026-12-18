// import { db } from "@/lib/db";

// /** Shown whenever LIVE payments are not enabled, so nobody mistakes test payments for real ones. */
// export async function DemoBanner() {
//   const live = await db.paymentConfiguration.findUnique({ where: { mode: "LIVE" } });
//   if (live?.isEnabled) return null;
//   return (
//     <div className="bg-yellow-500/90 px-4 py-1.5 text-center text-xs font-semibold text-black">
//       DEMO MODE — payments are test transactions. No real money is charged.
//     </div>
//   );
// }
