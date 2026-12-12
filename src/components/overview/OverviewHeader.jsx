import React from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, FileSpreadsheet, FileText, Upload } from "lucide-react";
import { rt } from "@/lib/reportsI18n";
import { monthName } from "@/lib/taxTypes";
import CompanyPicker from "./CompanyPicker";

const MONTHS = Array.from({ length: 12 }, (_, index) => index + 1);

// Sticky page bar: title and date on the left, the board controls on the right.
export default function OverviewHeader({
  lang,
  dateLabel,
  companies,
  company,
  onCompany,
  year,
  month,
  onYear,
  onMonth,
  onExcel,
  onPdf,
  busy,
}) {
  return (
    <div className="sticky top-16 z-20 -mx-4 -mt-4 border-b border-border bg-card/95 px-4 py-4 backdrop-blur lg:-mx-6 lg:-mt-6 lg:px-6 print:hidden">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-foreground">
            {rt(lang, "rep.ov.title")}
          </h1>
          <p className="mt-1 text-[12px] font-medium text-muted-foreground">{dateLabel}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <CompanyPicker
            companies={companies}
            value={company}
            onChange={onCompany}
            allLabel={rt(lang, "rep.ov.allCompanies")}
            searchLabel={rt(lang, "rep.ov.searchCompany")}
            emptyLabel={rt(lang, "rep.ov.noCompany")}
          />

          <div className="flex h-9 items-center gap-1 rounded-lg border border-border bg-card px-1">
            <button
              type="button"
              onClick={() => onYear(year - 1)}
              className="rounded p-1 text-muted-foreground transition-colors hover:text-foreground"
              aria-label={rt(lang, "rep.ov.prevYear")}
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
            </button>
            <select
              value={month}
              onChange={(event) => onMonth(Number(event.target.value))}
              className="h-7 cursor-pointer bg-transparent text-sm text-foreground outline-none"
              aria-label={rt(lang, "rep.month")}
            >
              {MONTHS.map((value) => (
                <option key={value} value={value}>
                  {monthName(value, lang)}
                </option>
              ))}
            </select>
            <span className="digits text-sm font-medium text-foreground">{year}</span>
            <button
              type="button"
              onClick={() => onYear(year + 1)}
              className="rounded p-1 text-muted-foreground transition-colors hover:text-foreground"
              aria-label={rt(lang, "rep.year")}
            >
              <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>

          <button
            type="button"
            onClick={onExcel}
            disabled={busy}
            title={rt(lang, "rep.excel")}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors duration-150 hover:text-foreground disabled:opacity-50"
          >
            <FileSpreadsheet className="h-[18px] w-[18px]" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={onPdf}
            disabled={busy}
            title={rt(lang, "rep.pdf")}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors duration-150 hover:text-foreground disabled:opacity-50"
          >
            <FileText className="h-[18px] w-[18px]" strokeWidth={1.5} />
          </button>

          <Link
            to="/upload"
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors duration-150 hover:bg-primary/90"
          >
            <Upload className="h-4 w-4" strokeWidth={1.5} />
            {rt(lang, "rep.ov.upload")}
          </Link>
        </div>
      </div>
    </div>
  );
}