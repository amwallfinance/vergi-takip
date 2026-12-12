import React from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const TONE = {
  default: "text-foreground",
  primary: "text-primary",
  amber: "text-traffic-amber",
  red: "text-traffic-red",
  green: "text-traffic-green",
};

const BAR = {
  default: "bg-muted-foreground/40",
  primary: "bg-primary",
  amber: "bg-traffic-amber",
  red: "bg-traffic-red",
  green: "bg-traffic-green",
};

export default function MetricCard({ label, value, hint, tone = "default", icon: Icon }) {
  return (
    <Card className="relative p-5 border-border overflow-hidden">
      <span className={cn("absolute inset-y-0 start-0 w-1", BAR[tone])} />
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs text-muted-foreground">{label}</span>
        {Icon && <Icon className={cn("h-4 w-4 shrink-0", TONE[tone])} />}
      </div>
      <div className={cn("mt-2 font-display font-bold digits", TONE[tone])} style={{ fontSize: "clamp(1.25rem, 2vw, 1.6rem)" }}>
        {value}
      </div>
      {hint && <p className="text-[11px] text-muted-foreground mt-1">{hint}</p>}
    </Card>
  );
}