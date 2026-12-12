import React from "react";
import { Link } from "react-router-dom";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { rt } from "@/lib/reportsI18n";
import { monthName } from "@/lib/taxTypes";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

// Turkish month initials of the chart axis: Ocak .. Aralık.
const INITIALS = ["O", "Ş", "M", "N", "M", "H", "T", "A", "E", "E", "K", "A"];

const tl = (value, decimals = 2) => `₺${formatNumber(value, decimals)}`;

// Compact TL axis label: ₺0, ₺50B (bin), ₺1,2Mn (milyon).
const compactTl = (value) => {
  const n = Number(value) || 0;
  const abs = Math.abs(n);
  if (abs >= 1000000) return `₺${formatNumber(n / 1000000, abs % 1000000 === 0 ? 0 : 1)}Mn`;
  if (abs >= 1000) return `₺${formatNumber(n / 1000, 0)}B`;
  return `₺${formatNumber(n, 0)}`;
};

function CurrentDot({ cx, cy, payload }) {
  if (cx == null || cy == null || !payload?.currentPayable) return <g />;
  return (
    <circle
      cx={cx}
      cy={cy}
      r={4}
      fill="hsl(var(--destructive))"
      stroke="hsl(var(--card))"
      strokeWidth={2}
    />
  );
}

function CardTooltip({ active, payload, lang }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  const diff =
    row.current !== null && row.previous !== null ? row.current - row.previous : null;

  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-[11px] shadow-md">
      <div className="font-semibold text-foreground">
        {monthName(row.month, lang)} {row.year}
      </div>
      <div className="mt-1 space-y-0.5 text-muted-foreground">
        <div>
          <span className="font-medium text-foreground">{rt(lang, "rep.dv.kpi.thisYear")}:</span>{" "}
          {row.currentPayable
            ? `${rt(lang, "rep.dv.kpi.payable")} ${tl(row.currentPayable)}`
            : row.current === null
              ? "—"
              : tl(row.current)}
        </div>
        <div>
          <span className="font-medium text-foreground">
            {rt(lang, "rep.dv.kpi.prevYearShort")}:
          </span>{" "}
          {row.previousPayable
            ? `${rt(lang, "rep.dv.kpi.payable")} ${tl(row.previousPayable)}`
            : row.previous === null
              ? "—"
              : tl(row.previous)}
        </div>
        <div>
          <span className="font-medium text-foreground">{rt(lang, "rep.dv.kpi.diff")}:</span>{" "}
          {diff === null ? "—" : tl(diff)}
        </div>
      </div>
    </div>
  );
}

export default function DevredenKpiCard({ card, lang, compact = false }) {
  if (!card) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-10 text-center text-sm text-muted-foreground">
        {rt(lang, "rep.dv.none")}
      </div>
    );
  }

  const { latest, mode, devreden, payable, prevValue, change, changePct, prevYearValue, p01, chartYear, months } = card;
  const data = months.map((row) => ({ ...row, year: chartYear, name: INITIALS[row.month - 1] }));
  const bigNumber = mode === "payable" ? `${rt(lang, "rep.dv.kpi.payable")} ${tl(payable)}` : tl(devreden);

  return (
    <div
      className={cn(
        "rounded-2xl border border-dashed border-border bg-card text-center",
        compact ? "px-5 py-6" : "px-6 py-8 md:px-10 md:py-10"
      )}
    >
      <p className={cn("text-muted-foreground", compact ? "text-[11px]" : "text-xs")}>
        {rt(lang, "rep.dv.kpi.label")} · {monthName(latest.month, lang)} {latest.year}
      </p>

      <div
        className={cn(
          "digits mx-auto mt-3 font-bold leading-none tracking-tight",
          compact ? "text-3xl" : "text-4xl md:text-5xl",
          mode === "payable" ? "text-destructive" : "text-foreground"
        )}
      >
        {latest.docId ? (
          <Link to={`/declarations/${latest.docId}`} className="hover:underline">
            {bigNumber}
          </Link>
        ) : (
          bigNumber
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
        {latest.isCorrection && (
          <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
            {rt(lang, "rep.dv.kpi.correction")}
          </span>
        )}
        {latest.source === "slip" && (
          <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
            {rt(lang, "rep.dv.kpi.slip")}
          </span>
        )}
        {p01 && (
          <Link
            to={`/declarations/${latest.docId}`}
            className="rounded-full bg-destructive/10 px-2 py-0.5 text-[10px] font-medium text-destructive hover:underline"
          >
            {rt(lang, "rep.dv.kpi.p01")} {tl(p01.diff, 0)}
          </Link>
        )}
      </div>

      {change === null ? (
        <p className="mt-2 text-[11px] text-muted-foreground">{rt(lang, "rep.dv.kpi.noPrev")}</p>
      ) : (
        <p className="mt-2 text-[11px] text-muted-foreground">
          <span className="font-semibold text-primary">
            {change >= 0 ? "▲" : "▼"} {formatNumber(Math.abs(changePct ?? 0), 0)}%
          </span>{" "}
          {rt(lang, "rep.dv.kpi.vsPrev")}{" "}
          <span className="font-semibold text-muted-foreground">({tl(prevValue)})</span>
        </p>
      )}

      <p className="mt-1 text-[11px] text-muted-foreground">
        {prevYearValue === null
          ? rt(lang, "rep.dv.kpi.noPrevYear")
          : `${rt(lang, "rep.dv.kpi.prevYear")}: ${tl(prevYearValue)}`}
      </p>

      <div className={cn("mt-4", compact ? "h-36" : "h-56 md:h-64")} dir="ltr">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="hsl(var(--border))" strokeDasharray="2 4" />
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
              content={<CardTooltip lang={lang} />}
              cursor={{ stroke: "hsl(var(--border))", strokeWidth: 1 }}
            />
            <Line
              type="monotone"
              dataKey="previous"
              stroke="hsl(var(--muted-foreground))"
              strokeWidth={1.5}
              dot={false}
              connectNulls={false}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="current"
              stroke="hsl(var(--foreground))"
              strokeWidth={2.5}
              dot={<CurrentDot />}
              connectNulls={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}