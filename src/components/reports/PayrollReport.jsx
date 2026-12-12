import React from "react";
import { HandCoins, ShieldCheck, Users, Wallet } from "lucide-react";
import MetricCard from "@/components/forecast/MetricCard";
import MonthMatrixTable from "./MonthMatrixTable";
import { rt } from "@/lib/reportsUi";
import { st } from "@/lib/reportTabsUi";
import { formatCurrency } from "@/lib/format";

export default function PayrollReport({ rows, totals, lang, filename }) {
  const sgkTotal = (totals.sgkEmployee || 0) + (totals.sgkEmployer || 0);

  const metrics = [
    { key: "headcount", label: rt(lang, "headcount"), kind: "number", total: "" },
    { key: "gross", label: st(lang, "gross"), kind: "currency", total: totals.gross },
    { key: "sgkEmployee", label: st(lang, "sgk_employee"), kind: "currency", total: totals.sgkEmployee },
    { key: "sgkEmployer", label: st(lang, "sgk_employer"), kind: "currency", total: totals.sgkEmployer },
    { key: "incomeTax", label: st(lang, "income_tax"), kind: "currency", total: totals.incomeTax },
    { key: "stampTax", label: st(lang, "stamp_tax"), kind: "currency", total: totals.stampTax },
    { key: "payrollNet", label: st(lang, "net_pay"), kind: "currency", total: totals.payrollNet },
    {
      key: "payrollCost",
      label: st(lang, "employer_cost"),
      kind: "currency",
      total: totals.payrollCost,
      strong: true,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard
          label={st(lang, "gross")}
          value={formatCurrency(totals.gross, 0)}
          hint={rt(lang, "payroll_note")}
          tone="primary"
          icon={Users}
        />
        <MetricCard
          label={st(lang, "sgk_total")}
          value={formatCurrency(sgkTotal, 0)}
          hint={st(lang, "sgk_sub")}
          tone="amber"
          icon={ShieldCheck}
        />
        <MetricCard
          label={st(lang, "income_tax")}
          value={formatCurrency((totals.incomeTax || 0) + (totals.stampTax || 0), 0)}
          hint={st(lang, "stamp_tax")}
          tone="green"
          icon={HandCoins}
        />
        <MetricCard
          label={st(lang, "employer_cost")}
          value={formatCurrency(totals.payrollCost, 0)}
          hint={rt(lang, "payroll_note")}
          tone="red"
          icon={Wallet}
        />
      </div>

      <MonthMatrixTable
        title={st(lang, "sgk_title")}
        subtitle={st(lang, "sgk_sub")}
        lang={lang}
        metrics={metrics}
        data={rows}
        filename={filename}
        exportLabel={st(lang, "export_section")}
      />
    </div>
  );
}