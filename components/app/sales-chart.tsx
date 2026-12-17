"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatINR } from "@/lib/money";

export interface SalesPoint {
  day: string;
  total_paise: number;
  sales_count: number;
}

function dayLabel(day: string): string {
  const date = new Date(`${day}T00:00:00`);
  if (Number.isNaN(date.getTime())) return day;
  return new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric" }).format(date);
}

export function SalesChart({ data }: { data: SalesPoint[] }) {
  const chartData = data.map((point) => ({
    day: dayLabel(point.day),
    revenue: Math.round(point.total_paise / 100),
    sales: Number(point.sales_count),
  }));

  return (
    <div className="h-64 w-full" role="img" aria-label="Sales for the last 7 days">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
          <defs>
            <linearGradient id="kaveria-revenue" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3FE3F5" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#3D6BFF" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#1d2b46" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="day"
            tick={{ fill: "#6f7fa3", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: "#6f7fa3", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(value: number) => `₹${value >= 1000 ? `${Math.round(value / 1000)}k` : value}`}
          />
          <Tooltip
            cursor={{ stroke: "#3d6bff", strokeOpacity: 0.3 }}
            contentStyle={{
              background: "#0e1626",
              border: "1px solid #1d2b46",
              borderRadius: 10,
              fontSize: 12,
              color: "#f2f6ff",
            }}
            formatter={(value) => [formatINR(Number(value) * 100), "Revenue"]}
          />
          <Area
            type="monotone"
            dataKey="revenue"
            stroke="#3FE3F5"
            strokeWidth={2}
            fill="url(#kaveria-revenue)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
