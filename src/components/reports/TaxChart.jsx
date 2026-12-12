import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card } from "@/components/ui/card";
import { rt } from "@/lib/reportsUi";
import { monthName } from "@/lib/auditUi";
import { formatCurrency } from "@/lib/format";

export default function TaxChart({ rows, lang }) {
  const data = rows.map((row) => ({
    name: monthName(lang, row.month).slice(0, 4),
    output: Math.round(row.kdvOutput),
    input: Math.round(row.kdvInput),
  }));

  return (
    <Card className="p-5 border-border">
      <h2 className="font-display font-semibold text-sm text-foreground mb-4">{rt(lang, "chart_title")}</h2>
      <div style={{ height: 280 }} dir="ltr">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
            <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" width={62} />
            <Tooltip
              formatter={(value) => formatCurrency(value)}
              contentStyle={{
                borderRadius: 8,
                border: "1px solid hsl(var(--border))",
                fontSize: 12,
              }}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="output" name={rt(lang, "kdv_output")} fill="hsl(var(--chart-1))" radius={[3, 3, 0, 0]} />
            <Bar dataKey="input" name={rt(lang, "kdv_input")} fill="hsl(var(--chart-3))" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}