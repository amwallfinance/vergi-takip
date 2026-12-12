import React from "react";
import {
  AreaChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { useLang } from "@/lib/LanguageContext";
import { formatCurrency } from "@/lib/format";

// Series colors tuned to sit on the navy hero panel.
const BASE_COLOR = "#5b8def";
const VAT_COLOR = "#f2c265";
const AXIS_COLOR = "#9fb0d0";
const LOCALE = { ar: "ar", tr: "tr-TR", en: "en" };

const compact = (value) => {
  if (!value) return "0";
  return new Intl.NumberFormat("tr-TR", { notation: "compact", maximumFractionDigits: 1 }).format(value);
};

function ChartTooltip({ active, payload, label }) {
  const { t } = useLang();
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="min-w-[10rem] rounded-lg border border-border bg-card px-3 py-2 shadow-lg">
      <p className="mb-1 text-xs text-muted-foreground">{label}</p>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="flex items-center justify-between gap-4 text-xs">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span className="h-2 w-2 rounded-full" style={{ background: entry.stroke || entry.color }} />
            {entry.dataKey === "base" ? t("dashboard.base_short") : t("dashboard.total_vat")}
          </span>
          <span className="digits font-semibold text-foreground">{formatCurrency(entry.value, 0)}</span>
        </div>
      ))}
    </div>
  );
}

export default function TrendChart({ data }) {
  const { t, lang } = useLang();
  const locale = LOCALE[lang] || "tr-TR";

  const chartData = (data || []).map((d) => ({
    ...d,
    label: new Intl.DateTimeFormat(locale, { month: "short" }).format(new Date(2020, d.month - 1, 1)),
  }));

  const hasData = chartData.some((d) => d.base > 0 || d.vat > 0);

  if (!hasData) {
    return (
      <div className="flex h-[240px] items-center justify-center rounded-lg border border-sidebar-border text-xs text-sidebar-foreground">
        {t("dashboard.no_data")}
      </div>
    );
  }

  return (
    <div>
      <div className="mb-2 flex items-center gap-4 text-[11px] text-sidebar-foreground">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full" style={{ background: BASE_COLOR }} />
          {t("dashboard.base_short")}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full" style={{ background: VAT_COLOR }} />
          {t("dashboard.total_vat")}
        </span>
      </div>
      <div className="h-[240px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id="dashBaseFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={BASE_COLOR} stopOpacity={0.32} />
                <stop offset="100%" stopColor={BASE_COLOR} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.08)" />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fill: AXIS_COLOR, fontSize: 11 }}
              dy={6}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              width={48}
              tick={{ fill: AXIS_COLOR, fontSize: 11 }}
              tickFormatter={compact}
            />
            <Tooltip content={<ChartTooltip />} cursor={{ stroke: "rgba(255,255,255,0.2)" }} />
            <Area
              type="monotone"
              dataKey="base"
              stroke={BASE_COLOR}
              strokeWidth={2}
              fill="url(#dashBaseFill)"
              dot={false}
              activeDot={{ r: 4, strokeWidth: 0 }}
            />
            <Line
              type="monotone"
              dataKey="vat"
              stroke={VAT_COLOR}
              strokeWidth={2}
              strokeDasharray="5 4"
              dot={false}
              activeDot={{ r: 4, strokeWidth: 0 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}