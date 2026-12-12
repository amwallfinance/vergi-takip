import React from "react";
import { Sparkles } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useLang } from "@/lib/LanguageContext";
import { tb } from "@/lib/trialBalanceUi";

export default function OpinionCard({ record }) {
  const { lang } = useLang();
  const opinion = (record.opinion || "").trim();
  const notes = (record.notes || "").trim();

  return (
    <Card className="border-border overflow-hidden">
      <div className="px-4 py-3 border-b border-border bg-secondary/30 flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-primary" />
        <h2 className="font-display font-semibold text-sm text-foreground">{tb(lang, "opinion")}</h2>
      </div>
      <div className="p-4 space-y-3">
        <p className="text-sm leading-relaxed text-foreground whitespace-pre-line">
          {opinion || tb(lang, "opinion_empty")}
        </p>
        {notes && (
          <div className="rounded-lg border border-border bg-secondary/30 px-3 py-2">
            <div className="text-[11px] font-medium text-muted-foreground mb-0.5">{tb(lang, "notes")}</div>
            <p className="text-xs text-muted-foreground whitespace-pre-line">{notes}</p>
          </div>
        )}
      </div>
    </Card>
  );
}