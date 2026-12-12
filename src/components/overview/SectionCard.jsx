import React from "react";
import { cn } from "@/lib/utils";

// The single card shell of the dashboard: 14px radius, hairline border, very
// soft shadow. No fills, no gradients.
export default function SectionCard({ title, action, children, className, bodyClassName, id }) {
  return (
    <section
      id={id}
      className={cn(
        "overflow-hidden rounded-[14px] border border-border bg-card shadow-[0_1px_2px_rgba(0,0,0,0.04)]",
        className
      )}
    >
      {title && (
        <header className="flex items-center justify-between gap-3 border-b border-border px-6 py-4">
          <h2 className="text-[15px] font-semibold uppercase tracking-[0.04em] text-muted-foreground">
            {title}
          </h2>
          {action}
        </header>
      )}
      <div className={cn("px-6 py-5", bodyClassName)}>{children}</div>
    </section>
  );
}