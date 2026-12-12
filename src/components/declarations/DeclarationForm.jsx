import React from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import DeclarationField from "@/components/declarations/DeclarationField";
import { groupFields, groupTitle } from "@/lib/taxTypes";
import { dt } from "@/lib/declI18n";
import { useLang } from "@/lib/LanguageContext";

export default function DeclarationForm({ fields, statuses, locked, onChange, onCommit, onReextract, reextracting }) {
  const { lang } = useLang();
  const groups = groupFields(fields);

  return (
    <div className="space-y-4">
      {groups.map((group) => (
        <section key={group.key} className="space-y-2">
          <div className="flex items-center justify-between gap-2 border-b border-border pb-1.5">
            <h4 className="text-xs font-semibold text-foreground">{groupTitle(group.key, lang)}</h4>
            {onReextract && !locked && (
              <Button
                size="sm"
                variant="ghost"
                className="h-7 text-[11px]"
                disabled={reextracting}
                onClick={() => onReextract(group.key)}
              >
                {reextracting ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <RefreshCw className="h-3 w-3" />
                )}
                {reextracting ? dt(lang, "review.reextracting") : dt(lang, "review.reextract")}
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {group.fields.map((field) => (
              <DeclarationField
                key={field.code}
                field={field}
                status={statuses.get(field.code) || "ok"}
                locked={locked}
                onChange={(value) => onChange(field.code, value)}
                onCommit={(oldValue, newValue) => onCommit(field, oldValue, newValue)}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}