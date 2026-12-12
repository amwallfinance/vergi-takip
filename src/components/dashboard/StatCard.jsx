import React from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import useCountUp from "@/hooks/use-count-up";

// Descending dot-grid accent (rows of 4 / 3 / 2 / 1), each dot lit in sequence.
const DOTS = [
  [14, 14, 0.54],
  [38, 14, 0.36],
  [62, 14, 0.18],
  [86, 14, 0],
  [38, 38, 0.54],
  [62, 38, 0.36],
  [86, 38, 0.18],
  [62, 62, 0.54],
  [86, 62, 0.36],
  [86, 86, 0.54],
];

const TONE = {
  primary: "hsl(var(--primary))",
  green: "hsl(var(--traffic-green))",
  amber: "hsl(var(--traffic-amber))",
  red: "hsl(var(--traffic-red))",
};

export default function StatCard({ title, value, format, details = [], tone = "primary", children }) {
  const animated = useCountUp(value);

  return (
    <Card
      className="relative h-full overflow-hidden border-border p-5"
      style={{
        backgroundImage:
          "radial-gradient(120% 120% at 100% 0%, hsl(var(--primary) / 0.14), transparent 62%)",
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        <svg aria-hidden="true" viewBox="0 0 100 100" className="h-10 w-10 shrink-0">
          {DOTS.map(([cx, cy, delay]) => (
            <circle
              key={`${cx}-${cy}`}
              className="dash-dot"
              cx={cx}
              cy={cy}
              r="9"
              style={{ fill: TONE[tone], animationDelay: `${delay}s` }}
            />
          ))}
        </svg>
      </div>

      <p
        className="digits mt-4 font-display font-bold leading-none tracking-tight text-foreground"
        style={{ fontSize: "clamp(1.9rem, 3.2vw, 2.9rem)" }}
      >
        {format(animated)}
      </p>

      {details.length > 0 && (
        <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
          {details.map((d) => (
            <div key={d.label} className="min-w-0">
              <dt className="text-[11px] text-muted-foreground">{d.label}</dt>
              <dd
                className={cn(
                  "digits text-sm font-semibold",
                  d.tone === "red" ? "text-destructive" : "text-foreground"
                )}
              >
                {d.value}
              </dd>
            </div>
          ))}
        </dl>
      )}

      {children}
    </Card>
  );
}