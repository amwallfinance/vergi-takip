import React from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { STATUS_META, TYPE_ORDER, monthName, statusLabel, typeLabel } from "@/lib/taxTypes";
import { dt } from "@/lib/declI18n";
import { useLang } from "@/lib/LanguageContext";

const ALL = "all";
const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 7 }, (_, i) => CURRENT_YEAR - i);
const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);

export default function DeclarationFilters({ value, companies, workplaces = [], onChange }) {
  const { lang } = useLang();
  const set = (patch) => onChange({ ...value, ...patch });

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2">
      <Select value={value.company} onValueChange={(v) => set({ company: v })}>
        <SelectTrigger className="h-9">
          <SelectValue placeholder={dt(lang, "inbox.filter_company")} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{dt(lang, "inbox.filter_company")} · {lang === "tr" ? "tümü" : "الكل"}</SelectItem>
          {companies.map((c) => (
            <SelectItem key={c.id} value={c.id}>
              {c.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={value.status} onValueChange={(v) => set({ status: v })}>
        <SelectTrigger className="h-9">
          <SelectValue placeholder={dt(lang, "inbox.filter_status")} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{dt(lang, "inbox.filter_status")} · {lang === "tr" ? "tümü" : "الكل"}</SelectItem>
          {Object.keys(STATUS_META).map((code) => (
            <SelectItem key={code} value={code}>
              {statusLabel(code, lang)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={value.type} onValueChange={(v) => set({ type: v })}>
        <SelectTrigger className="h-9">
          <SelectValue placeholder={dt(lang, "inbox.filter_type")} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{dt(lang, "inbox.filter_type")} · {lang === "tr" ? "tümü" : "الكل"}</SelectItem>
          {TYPE_ORDER.map((code) => (
            <SelectItem key={code} value={code}>
              {typeLabel(code, lang)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {workplaces.length > 0 && (
        <Select value={value.workplace || ALL} onValueChange={(v) => set({ workplace: v })}>
          <SelectTrigger className="h-9">
            <SelectValue placeholder={dt(lang, "wp.title")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>
              {dt(lang, "wp.title")} · {dt(lang, "inbox.all")}
            </SelectItem>
            {workplaces.map((workplace) => (
              <SelectItem key={workplace.id} value={workplace.id}>
                {workplace.unvan || workplace.sicil_no_digits}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      <Select value={value.year} onValueChange={(v) => set({ year: v })}>
        <SelectTrigger className="h-9">
          <SelectValue placeholder={dt(lang, "inbox.filter_year")} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>
            {dt(lang, "inbox.filter_year")} · {dt(lang, "inbox.all")}
          </SelectItem>
          {YEARS.map((year) => (
            <SelectItem key={year} value={String(year)}>
              {year}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={value.month} onValueChange={(v) => set({ month: v })}>
        <SelectTrigger className="h-9">
          <SelectValue placeholder={dt(lang, "inbox.filter_month")} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>
            {dt(lang, "inbox.filter_month")} · {dt(lang, "inbox.all")}
          </SelectItem>
          {MONTHS.map((month) => (
            <SelectItem key={month} value={String(month)}>
              {monthName(month, lang)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}