"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const GOLD = "#D4AF37";
const axis = { stroke: "#BDBDBD", fontSize: 11 };
const tip = { contentStyle: { background: "#171717", border: "1px solid #D4AF3755", borderRadius: 8, color: "#fff" } };

export function DashboardCharts({ sales, statuses, top }: {
  sales: { day: string; revenue: number }[]; statuses: { status: string; count: number }[]; top: { name: string; qty: number }[];
}) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="rounded-xl border border-gold/20 bg-ink-2 p-4 lg:col-span-2">
        <h3 className="mb-3 font-semibold">Revenue — last 30 days (ETB)</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={sales}>
              <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={GOLD} stopOpacity={0.5} /><stop offset="95%" stopColor={GOLD} stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid stroke="#ffffff10" /><XAxis dataKey="day" {...axis} interval={4} /><YAxis {...axis} width={55} />
              <Tooltip {...tip} formatter={(v) => [`ETB ${Number(v).toLocaleString()}`, "Revenue"]} />
              <Area type="monotone" dataKey="revenue" stroke={GOLD} fill="url(#g)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="rounded-xl border border-gold/20 bg-ink-2 p-4">
        <h3 className="mb-3 font-semibold">Orders by status</h3>
        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={statuses}>
              <CartesianGrid stroke="#ffffff10" /><XAxis dataKey="status" {...axis} /><YAxis {...axis} allowDecimals={false} width={30} />
              <Tooltip {...tip} /><Bar dataKey="count" fill={GOLD} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="rounded-xl border border-gold/20 bg-ink-2 p-4">
        <h3 className="mb-3 font-semibold">Best-selling products (units)</h3>
        <div className="h-60">
          {top.length === 0 ? <p className="pt-20 text-center text-sm text-muted">No sales yet.</p> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={top} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid stroke="#ffffff10" /><XAxis type="number" {...axis} allowDecimals={false} />
                <YAxis type="category" dataKey="name" {...axis} width={110} />
                <Tooltip {...tip} /><Bar dataKey="qty" fill={GOLD} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
