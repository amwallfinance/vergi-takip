import React from "react";
import { Link } from "react-router-dom";
import { FileText, ReceiptText, ListChecks } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import MetricCard from "@/components/forecast/MetricCard";
import SectionTable from "@/components/reports/SectionTable";
import { useLang } from "@/lib/LanguageContext";
import { formatNumber } from "@/lib/format";
import { st } from "@/lib/reportTabsUi";
import { rt } from "@/lib/reportsUi";
import {
  declarationFieldSections,
  declarationFieldTotals,
} from "@/lib/declarationFieldsReport";

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);
const pad = (month) => String(month).padStart(2, "0");

// Report on the declaration boxes ("Beyanname alanları") extracted on the
// document review screen — one section per declaration type, month by month.
export default function DeclarationFieldsReport({ documents, year, lang, filename }) {
  const { t } = useLang();
  const sections = declarationFieldSections({ documents, year });
  const totals = declarationFieldTotals(sections);

  if (sections.length === 0) {
    return (
      <Card className="p-10 text-center border-border">
        <ReceiptText className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
        <p className="text-sm text-muted-foreground">{st(lang, "decl_fields_empty")}</p>
        <Button asChild variant="outline" className="mt-4">
          <Link to="/upload">{rt(lang, "upload")}</Link>
        </Button>
      </Card>
    );
  }

  const columns = [
    {
      key: "code",
      label: st(lang, "field_code"),
      align: "start",
      render: (r) => <span className="digits text-xs text-muted-foreground">{r.code || "—"}</span>,
      value: (r) => r.code || "",
    },
    {
      key: "label",
      label: st(lang, "field_label"),
      align: "start",
      render: (r) => <span className="block max-w-[16rem] truncate" title={r.label || r.code}>{r.label || r.code || "—"}</span>,
      value: (r) => r.label || r.code || "",
    },
    ...MONTHS.map((month) => ({
      key: `m${month}`,
      label: pad(month),
      render: (r) => (r.values?.[month] ? formatNumber(r.values[month], 2) : "—"),
      value: (r) => r.values?.[month] || 0,
    })),
    {
      key: "total",
      label: st(lang, "year_total"),
      render: (r) => <span className="font-medium">{formatNumber(r.total || 0, 2)}</span>,
      value: (r) => r.total || 0,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MetricCard
          label={st(lang, "decl_files")}
          value={String(totals.docs)}
          hint={`${year}`}
          tone="primary"
          icon={ReceiptText}
        />
        <MetricCard
          label={st(lang, "decl_field_count")}
          value={String(totals.fields)}
          tone="default"
          icon={ListChecks}
        />
        <MetricCard
          label={rt(lang, "doc_types_title")}
          value={String(totals.types)}
          tone="green"
          icon={FileText}
        />
      </div>

      {sections.map((section) => (
        <SectionTable
          key={section.doc_type}
          title={t(`doc.types.${section.doc_type}`)}
          subtitle={`${st(lang, "decl_fields_sub")} · ${section.docs} ${st(lang, "decl_files")}`}
          columns={columns}
          rows={section.rows}
          footer={{
            code: "",
            label: st(lang, "year_total"),
            ...MONTHS.reduce((acc, month) => ({ ...acc, [`m${month}`]: section.monthTotals[month] || 0 }), {}),
            total: section.total,
          }}
          filename={`${filename}-${section.doc_type}.csv`}
          exportLabel={st(lang, "export_section")}
        />
      ))}
    </div>
  );
}