import React from "react";
import { STATUS_META, TONE_CLASS, statusLabel } from "@/lib/taxTypes";
import { useLang } from "@/lib/LanguageContext";
import { cn } from "@/lib/utils";

export default function StatusChip({ status, className }) {
  const { lang } = useLang();
  const meta = STATUS_META[status] || STATUS_META.uploaded;
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap",
        TONE_CLASS[meta.tone],
        className
      )}
    >
      {statusLabel(status, lang)}
    </span>
  );
}