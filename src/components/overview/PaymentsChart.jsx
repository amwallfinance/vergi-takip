import React from "react";
import { Link } from "react-router-dom";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { rt } from "@/lib/reportsI18n";
import { monthName } from "@/lib/taxTypes";
import { compactTl, tl } from "@/lib/overviewUi";

const NAVY = "#1E3A8A";
const NAVY_LIGHT = "#93A5CF";
const GRAY = "#94A3B8";

function ChartTooltip({ active, payload, lang }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-[11px] shadow-md">
      <div className="font-semibold text-foreground">
        {monthName(row.month, lang)} {row.year}
      </div>
      <div className="mt-1 space-y-0.5 text-muted-foreground">
        <div>
          {rt(lang, "rep.ov.kpi.tax")}:{" "}
          <span className="digits font-medium text-foreground">{tl(row.tax)}</span>
        </div>
        <div>
          SGK: <span className="digits font-medium text-foreground">{tl(row.sgk)}</span>
        </div>
        <div>
          {rt(lang, "rep.ov.total")}:{" "}
          <span className="digits font-medium text-foreground">{tl(row.tax + row.sgk)}</span>
        </div>
        {row.prev !== null && (
          <div>
            {rt(lang, "rep.ov.prevYear")}: <span className="digits">{tl(row.prev)}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function PaymentsChart({ lang, data = [], year, loading = false }) {
  const hasData = data.some((row) => row.tax || row.sgk);

  if (loading) {
    return <div className="h-[280px] w-full animate-pulse rounded-lg bg-muted" />;
  }

  if (!hasData) {
    return (
      <div className="flex h-[280px] flex-col items-center justify-center gap-3 text-center">
        <p className="text-[13px] text-muted-foreground">{rt(lang, "rep.ov.noPayments")}</p>
        <Link
          to="/upload"
          className="inline-flex h-8 items-center rounded-lg bg-primary px-3 text-[12px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          {rt(lang, "rep.ov.upload")}
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: NAVY }} />
          {rt(lang, "rep.ov.kpi.tax")}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: NAVY_LIGHT }} />
          SGK
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-px w-4" style={{ backgroundColor: GRAY }} />
          {rt(lang, "rep.ov.prevYear")}
        </span>
      </div>

      <div className="h-[280px] w-full" dir="ltr">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
            <XAxis
              dataKey="name"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              width={58}
              tickFormatter={compactTl}
              tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
            />
            <Tooltip
              content={<ChartTooltip lang={lang} />}
              cursor={{ fill: "hsl(var(--muted))", opacity: 0.5 }}
            />
            <Bar dataKey="tax" stackId="a" fill={NAVY} maxBarSize={22} isAnimationActive={false} />
            <Bar
              dataKey="sgk"
              stackId="a"
              fill={NAVY_LIGHT}
              maxBarSize={22}
              radius={[2, 2, 0, 0]}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="prev"
              stroke={GRAY}
              strokeWidth={1.5}
              dot={false}
              connectNulls
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <p className="mt-3 text-[11px] text-muted-foreground">{year}</p>
    </div>
  );
}