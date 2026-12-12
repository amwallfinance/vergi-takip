import React from "react";
import { useLang } from "@/lib/LanguageContext";
import { rt } from "@/lib/reportsI18n";
import { monthName } from "@/lib/taxTypes";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// Company + year (+ month) filters shared by every report.
export default function ReportFilters({
  companies = [],
  company,
  onCompany,
  year,
  onYear,
  years = [],
  month,
  onMonth,
  quarter,
  onQuarter,
}) {
  const { lang } = useLang();
  return (
    <>
      {onCompany && (
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">{rt(lang, "rep.company")}</label>
          <Select value={company} onValueChange={onCompany}>
            <SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{rt(lang, "rep.all")}</SelectItem>
              {companies.map((item) => (
                <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      {onYear && (
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">{rt(lang, "rep.year")}</label>
          <Select value={String(year)} onValueChange={(value) => onYear(Number(value))}>
            <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
            <SelectContent>
              {years.map((value) => (
                <SelectItem key={value} value={String(value)}>{value}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      {onMonth && (
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">{rt(lang, "rep.month")}</label>
          <Select value={String(month)} onValueChange={(value) => onMonth(Number(value))}>
            <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
            <SelectContent>
              {Array.from({ length: 12 }, (_, index) => index + 1).map((value) => (
                <SelectItem key={value} value={String(value)}>{monthName(value, lang)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      {onQuarter && (
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">{rt(lang, "rep.quarter")}</label>
          <Select value={String(quarter)} onValueChange={(value) => onQuarter(Number(value))}>
            <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
            <SelectContent>
              {[1, 2, 3, 4].map((value) => (
                <SelectItem key={value} value={String(value)}>{`${value}. ${rt(lang, "rep.quarter")}`}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    </>
  );
}