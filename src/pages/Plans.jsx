import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useLang } from "@/lib/LanguageContext";
import { useAuth } from "@/lib/AuthContext";
import { PLANS, UI, pick } from "@/lib/plans";
import PlanCard from "@/components/plans/PlanCard";
import PlanComparison from "@/components/plans/PlanComparison";
import { cn } from "@/lib/utils";

export default function Plans() {
  const { lang } = useLang();
  const { user } = useAuth();
  const [annual, setAnnual] = useState(true);
  const [current, setCurrent] = useState(null);
  const [busy] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!user?.id) return;
    base44.entities.Subscription.filter({ user_id: user.id }, { sort: "-created_date", limit: 1 })
      .then((page) => {
        const sub = page.items?.[0];
        if (sub && sub.status !== "canceled") setCurrent(sub.plan);
      })
      .catch(() => {});
    const params = new URLSearchParams(window.location.search);
    if (params.get("checkout") === "success") setNotice(pick(UI.success, lang));
  }, [user?.id]);

  // Online ödeme henüz yok (Stripe Türkiye'de kullanılamıyor; ileride iyzico eklenecek).
  const subscribe = async () => {
    setError("");
    setNotice(
      lang === "ar"
        ? "الدفع الإلكتروني غير متاح بعد. تواصل معنا لتفعيل الخطة."
        : lang === "tr"
          ? "Online ödeme henüz aktif değil. Planı etkinleştirmek için bizimle iletişime geçin."
          : "Online payment is not available yet. Contact us to activate this plan."
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-foreground leading-tight" style={{ fontSize: "clamp(1.5rem, 3vw, 2.25rem)" }}>
            {pick(UI.title, lang)}
          </h1>
          <p className="text-muted-foreground text-sm mt-1 max-w-2xl">{pick(UI.subtitle, lang)}</p>
        </div>
        <div className="inline-flex items-center rounded-lg border border-border bg-card p-1 shrink-0">
          <button
            type="button"
            onClick={() => setAnnual(false)}
            className={cn(
              "px-4 py-1.5 rounded-md text-sm transition-colors",
              !annual ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {pick(UI.monthly, lang)}
          </button>
          <button
            type="button"
            onClick={() => setAnnual(true)}
            className={cn(
              "px-4 py-1.5 rounded-md text-sm transition-colors",
              annual ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {pick(UI.annual, lang)}
            <span className="ms-1.5 text-[11px] opacity-80">{pick(UI.save, lang)}</span>
          </button>
        </div>
      </div>

      {(notice || error) && (
        <div
          className={cn(
            "rounded-lg border px-4 py-3 text-sm",
            error ? "border-destructive/40 bg-destructive/5 text-destructive" : "border-primary/30 bg-primary/5 text-foreground"
          )}
        >
          {error || notice}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
        {PLANS.map((plan) => (
          <PlanCard
            key={plan.id}
            plan={plan}
            annual={annual}
            lang={lang}
            current={current}
            busy={busy === plan.id}
            onSubscribe={subscribe}
          />
        ))}
      </div>

      <PlanComparison lang={lang} />

      <p className="text-xs text-muted-foreground">{pick(UI.vatNote, lang)}</p>
    </div>
  );
}