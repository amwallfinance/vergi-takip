import React from "react";
import { cn } from "@/lib/utils";
import { chipTone, CHIP_CLASS, DOT_CLASS } from "@/lib/deadlineChip";

export default function DaysChip({ days, label, className }) {
  const tone = chipTone(days);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium",
        CHIP_CLASS[tone],
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", DOT_CLASS[tone])} aria-hidden="true" />
      {label}
    </span>
  );
}