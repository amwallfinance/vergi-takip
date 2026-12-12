import React from "react";
import { Check } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/format";
import { pick, priceFor, UI } from "@/lib/plans";

export default function PlanCard({ plan, annual, lang, current, busy, onSubscribe }) {
  const price = priceFor(plan, annual);
  const full = plan.monthly * 12;

  return (
    <Card
      className={cn(
        "relative flex flex-col p-6 border-border h-full",
        plan.featured && "border-primary/50 shadow-md ring-1 ring-primary/20"
      )}
    >
      {plan.featured && (
        <span className="absolute -top-3 start-6 rounded-full bg-primary px-3 py-1 text-[11px] font-medium text-primary-foreground">
          {pick(UI.featured, lang)}
        </span>
      )}

      <div className="min-w-0">
        <h3 className="font-display font-bold text-lg text-foreground">{pick(plan.name, lang)}</h3>
        <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{pick(plan.tagline, lang)}</p>
      </div>

      <div className="mt-5">
        <div className="flex items-baseline gap-1.5">
          <span className="font-display font-bold text-foreground digits" style={{ fontSize: "clamp(1.6rem, 2.4vw, 2rem)" }}>
            {formatCurrency(price, 0)}
          </span>
          <span className="text-sm text-muted-foreground">
            / {pick(annual ? UI.perYear : UI.perMonth, lang)}
          </span>
        </div>
        {annual ? (
          <p className="text-[11px] text-muted-foreground mt-1">
            {pick(UI.yearlyBilling, lang)} · {pick(UI.insteadOf, lang)} {formatCurrency(full, 0)}
          </p>
        ) : (
          <p className="text-[11px] text-muted-foreground mt-1 digits">
            {formatCurrency(full * 0.8, 0)} {pick(UI.perYear, lang)} — {pick(UI.save, lang)}
          </p>
        )}
      </div>

      <ul className="mt-5 space-y-2.5 flex-1">
        {plan.highlights.map((item, i) => (
          <li key={i} className="flex items-start gap-2 text-sm text-foreground">
            <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <span className="leading-snug">{pick(item, lang)}</span>
          </li>
        ))}
      </ul>

      <Button
        className="mt-6 w-full"
        variant={plan.featured ? "default" : "outline"}
        disabled={busy || current === plan.id}
        onClick={() => onSubscribe(plan.id)}
      >
        {current === plan.id ? pick(UI.currentPlan, lang) : busy ? pick(UI.working, lang) : pick(UI.cta, lang)}
      </Button>
    </Card>
  );
}