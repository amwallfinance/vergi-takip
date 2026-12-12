import React from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { formatNumber } from "@/lib/format";
import { mt } from "@/lib/mizanUi";

const LINES = {
  ratio: [
    { key: "currentRatio", color: "hsl(var(--chart-1))" },
    { key: "liquidity", color: "hsl(var(--chart-2))" },
    { key: "debtEquity", color: "hsl(var(--chart-3))" },
  ],
  percent: [
    { key: "grossMargin", color: "hsl(var(--chart-1))" },
    { key: "opexRatio", color: "hsl(var(--chart-4))" },
    { key: "cashAssets", color: "hsl(var(--chart-5))" },
  ],
};

export default function MizanRatioTrend({ series = [], kind = "ratio", lang, title }) {
  if (!series.length) return null;
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <h3 className="mb-3 text-xs font-semibold text-muted-foreground">
        {title || mt(lang, "ratios.trend")} {kind === "percent" ? "(%)" : "(×)"}
      </h3>
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={series}>
            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} width={48} />
            <Tooltip formatter={(value) => formatNumber(value, 2)} />
            {LINES[kind].map((line) => (
              <Line
                key={line.key}
                type="monotone"
                dataKey={line.key}
                stroke={line.color}
                strokeWidth={2}
                dot={false}
                connectNulls
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}