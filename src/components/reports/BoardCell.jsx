import React from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Clock, CircleSlash, FilePenLine, AlertTriangle, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLang } from "@/lib/LanguageContext";
import { rt } from "@/lib/reportsI18n";

const ICONS = {
  approved: CheckCircle2,
  draft: FilePenLine,
  needs_type: AlertTriangle,
  missing: CircleSlash,
  late: Clock,
  na: Minus,
};

const TONE = {
  approved: "text-traffic-green",
  draft: "text-chart-5",
  needs_type: "text-traffic-amber",
  missing: "text-muted-foreground",
  late: "text-destructive",
};

const LABEL = {
  approved: "rep.board.approved",
  draft: "rep.board.draft",
  needs_type: "rep.board.needs_type",
  missing: "rep.missing",
  late: "rep.board.late",
};

export default function BoardCell({ state, docId, deadline }) {
  const { lang } = useLang();
  const Icon = ICONS[state] || CircleSlash;
  const title = deadline ? `${rt(lang, "rep.board.deadline")}: ${deadline}` : "";

  if (state === "na") {
    return (
      <span className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs text-muted-foreground/50">
        <Icon className="h-4 w-4 shrink-0" />—
      </span>
    );
  }

  return (
    <Link
      to={docId ? `/declarations/${docId}` : "/upload"}
      title={title}
      className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs hover:bg-secondary transition-colors"
    >
      <Icon className={cn("h-4 w-4 shrink-0", TONE[state])} />
      <span className={cn("truncate", state === "missing" ? "text-muted-foreground" : "text-foreground")}>
        {rt(lang, LABEL[state] || "rep.missing")}
      </span>
    </Link>
  );
}