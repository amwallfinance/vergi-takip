import React from "react";
import { FileSpreadsheet, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLang } from "@/lib/LanguageContext";
import { rt } from "@/lib/reportsI18n";

export default function ReportHeader({ title, subtitle, children, onExcel, onPdf, busy }) {
  const { lang } = useLang();
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-foreground text-2xl">{title}</h1>
          {subtitle && <p className="text-sm text-muted-foreground mt-1 max-w-3xl">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-2 print:hidden">
          {onExcel && (
            <Button variant="outline" size="sm" onClick={onExcel} disabled={busy}>
              <FileSpreadsheet className="h-4 w-4" />
              {rt(lang, "rep.excel")}
            </Button>
          )}
          {onPdf && (
            <Button variant="outline" size="sm" onClick={onPdf} disabled={busy}>
              <FileText className="h-4 w-4" />
              {rt(lang, "rep.pdf")}
            </Button>
          )}
        </div>
      </div>
      {children && <div className="flex flex-wrap items-end gap-3 print:hidden">{children}</div>}
    </div>
  );
}