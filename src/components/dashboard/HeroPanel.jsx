import React from "react";
import { useLang } from "@/lib/LanguageContext";
import { formatCurrency } from "@/lib/format";
import useCountUp from "@/hooks/use-count-up";
import TrendChart from "./TrendChart";

function Stat({ label, value, dot }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur-sm">
      <dt className="text-[11px] font-medium uppercase tracking-wide text-sidebar-foreground">{label}</dt>
      <dd className="digits mt-1.5 flex items-center gap-2 font-display text-xl font-semibold text-sidebar-accent-foreground md:text-2xl">
        {value}
        {dot}
      </dd>
    </div>
  );
}

export default function HeroPanel({ base, vat, remaining, trend }) {
  const { t } = useLang();
  const animated = useCountUp(base, 900);

  return (
    <section className="relative overflow-hidden rounded-2xl bg-sidebar p-6 shadow-xl ring-1 ring-white/10 md:p-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/25 via-transparent to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 -end-24 h-96 w-96 rounded-full bg-primary/30 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 -start-24 h-96 w-96 rounded-full bg-traffic-amber/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent"
      />

      <div className="relative grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-traffic-amber" aria-hidden="true" />
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-sidebar-foreground">
              {t("dashboard.total_base")}
            </p>
          </div>
          <p
            className="digits mt-3 bg-gradient-to-b from-white to-white/70 bg-clip-text font-display font-semibold leading-none tracking-tight text-transparent"
            style={{ fontSize: "clamp(2.5rem, 5.4vw, 4.75rem)" }}
          >
            {formatCurrency(animated, 0)}
          </p>
          <div className="mt-4 h-px w-full bg-gradient-to-r from-white/25 to-transparent" aria-hidden="true" />

          <dl className="mt-4 grid grid-cols-2 gap-3">
            <Stat label={t("dashboard.total_vat")} value={formatCurrency(vat, 0)} />
            <Stat
              label={t("dashboard.remaining")}
              value={formatCurrency(remaining, 0)}
              dot={remaining > 0 ? <span className="h-2 w-2 rounded-full bg-traffic-amber" aria-hidden="true" /> : null}
            />
          </dl>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
            <div className="mb-1 flex items-baseline justify-between gap-3">
              <p className="text-[11px] font-medium uppercase tracking-wide text-sidebar-foreground">
                {t("dashboard.trend")}
              </p>
              <span className="digits rounded-full border border-white/10 px-2 py-0.5 text-[11px] text-sidebar-foreground">
                {new Date().getFullYear()}
              </span>
            </div>
            <TrendChart data={trend} />
          </div>
        </div>
      </div>
    </section>
  );
}