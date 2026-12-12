import React from "react";
import { FileSpreadsheet, FileText, Loader2 } from "lucide-react";
import { useLang } from "@/lib/LanguageContext";
import { rt } from "@/lib/reportsI18n";
import { monthName } from "@/lib/taxTypes";

// Dark "private bank" header band: eyebrow, display title and the board controls.
export default function ComplianceHeader({
  title,
  subtitle,
  monthValue,
  onMonthChange,
  onExcel,
  onPdf,
  busy,
}) {
  const { lang } = useLang();
  const [year, month] = monthValue.split("-");
  const monthLabel = month ? `${monthName(Number(month), lang)} ${year}` : "";

  return (
    <section className="lux-up relative overflow-hidden rounded-2xl bg-stage px-6 py-8 text-paper shadow-xl ring-1 ring-brass/20 md:px-10 md:py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 -end-24 h-96 w-96 rounded-full bg-brass/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-44 -start-24 h-96 w-96 rounded-full bg-primary/20 blur-3xl"
      />

      <div className="relative flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brass">
            {monthLabel}
          </p>
          <h1 className="font-lux mt-3 text-[clamp(2.25rem,4.2vw,3.5rem)] font-medium leading-[1.05]">
            {title}
          </h1>
          {subtitle && <p className="mt-3 max-w-2xl text-sm leading-relaxed text-paper/60">{subtitle}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-3 print:hidden">
          <label className="inline-flex items-center rounded-full border border-brass/40 px-5 py-2.5">
            <span className="sr-only">{rt(lang, "rep.month")}</span>
            <input
              type="month"
              value={monthValue}
              onChange={(event) => onMonthChange(event.target.value)}
              className="font-lux bg-transparent text-lg text-paper outline-none [color-scheme:dark]"
            />
          </label>

          <button
            type="button"
            onClick={onExcel}
            disabled={busy}
            className="inline-flex h-11 items-center gap-2 rounded-full border border-brass/40 px-5 text-sm font-medium text-paper transition-colors hover:border-brass hover:bg-white/5 disabled:opacity-50"
          >
            <FileSpreadsheet className="h-4 w-4" />
            {rt(lang, "rep.excel")}
          </button>

          <button
            type="button"
            onClick={onPdf}
            disabled={busy}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-brass px-6 text-sm font-semibold text-stage transition-colors hover:bg-brass/90 disabled:opacity-70"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
            {rt(lang, "rep.pdf")}
          </button>
        </div>
      </div>

      <div
        aria-hidden="true"
        className="relative mt-8 h-px w-full bg-gradient-to-r from-brass/60 via-brass/20 to-transparent"
      />
    </section>
  );
}