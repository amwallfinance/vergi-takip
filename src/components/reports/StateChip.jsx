import React from "react";
import { useLang } from "@/lib/LanguageContext";
import { TONE_CLASS } from "@/lib/taxTypes";
import { rt } from "@/lib/reportsI18n";
import { cn } from "@/lib/utils";

const TONE = {
  approved: "green",
  draft: "purple",
  needs_type: "amber",
  missing: "gray",
  late: "red",
  open: "amber",
  resolved: "green",
};

const LABEL = {
  approved: "rep.board.approved",
  draft: "rep.board.draft",
  needs_type: "rep.board.needs_type",
  missing: "rep.missing",
  late: "rep.board.late",
  open: "rep.f.open",
  resolved: "rep.f.resolved",
};

export default function StateChip({ state, label, className }) {
  const { lang } = useLang();
  const tone = TONE[state] || "gray";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap",
        TONE_CLASS[tone],
        className
      )}
    >
      {label || rt(lang, LABEL[state] || "rep.missing")}
    </span>
  );
}