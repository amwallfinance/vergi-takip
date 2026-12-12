import React, { useRef } from "react";
import NumberInput from "@/components/documents/NumberInput";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { dt } from "@/lib/declI18n";
import { useLang } from "@/lib/LanguageContext";

const TONE = {
  error: "border-destructive/60 bg-destructive/5",
  warn: "border-traffic-amber/60 bg-traffic-amber/5",
  ok: "border-border bg-card",
};

export default function DeclarationField({ field, status, locked, onChange, onCommit }) {
  const { lang } = useLang();
  const startRef = useRef(field.value);
  const lowConfidence = Number(field.confidence) > 0 && Number(field.confidence) < 0.5;
  const isBoolean = field.value_type === "boolean";
  const isText = field.value_type === "text";

  return (
    <div
      className={cn("rounded-lg border p-2.5 space-y-1.5 transition-colors", TONE[status] || TONE.ok)}
      onFocus={() => {
        startRef.current = field.value;
      }}
      onBlur={() => {
        if (startRef.current !== field.value) onCommit(startRef.current, field.value);
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[10px] font-mono text-muted-foreground" dir="ltr">
            {field.code}
          </div>
          <div className="text-[11px] font-medium text-foreground leading-snug" dir="ltr">
            {field.label}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {field.is_negative && (
            <Badge variant="outline" className="text-[10px] text-destructive">
              (−)
            </Badge>
          )}
          {field.manual && (
            <Badge variant="outline" className="text-[10px]">
              {dt(lang, "review.manual")}
            </Badge>
          )}
        </div>
      </div>

      {isBoolean ? (
        <div className="flex gap-1">
          {[
            { value: "true", label: "Evet" },
            { value: "false", label: "Hayır" },
          ].map((option) => (
            <button
              key={option.value}
              type="button"
              disabled={locked}
              onClick={() => onChange(option.value)}
              className={cn(
                "rounded-md border px-3 py-1 text-xs transition-colors",
                field.value === option.value
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:bg-secondary",
                locked && "opacity-60"
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      ) : isText ? (
        <Input
          value={field.value ?? ""}
          onChange={(event) => onChange(event.target.value)}
          disabled={locked}
          className="h-8 text-sm"
          aria-label={field.label}
        />
      ) : (
        <NumberInput
          value={field.value}
          onChange={onChange}
          disabled={locked}
          className="h-8 text-sm"
          aria-label={field.label}
        />
      )}

      {lowConfidence && <p className="text-[10px] text-traffic-amber">{dt(lang, "review.uncertain")}</p>}
      {field.raw_text && field.raw_text !== field.value && (
        <p className="text-[10px] text-muted-foreground truncate" dir="ltr" title={field.raw_text}>
          {dt(lang, "review.source")}: {field.raw_text}
        </p>
      )}
    </div>
  );
}