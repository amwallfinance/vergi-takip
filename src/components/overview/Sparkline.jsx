import React from "react";
import { Line, LineChart, ResponsiveContainer } from "recharts";

// Tiny trend line of the last months: no axes, no dots, no animation.
export default function Sparkline({ values = [] }) {
  if (!values.length) return null;
  const data = values.map((value, index) => ({ index, value }));

  return (
    <div className="h-8 w-full" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
          <Line
            type="monotone"
            dataKey="value"
            stroke="hsl(var(--primary))"
            strokeWidth={1.5}
            dot={false}
            isAnimationActive={false}
            connectNulls
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}