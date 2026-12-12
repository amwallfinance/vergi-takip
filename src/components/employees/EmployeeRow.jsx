import React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Pencil, Trash2, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { et } from "@/lib/employeesUi";
import { formatCurrency } from "@/lib/format";
import { permitDaysLeft } from "@/lib/payroll";

const CELL = "px-3 py-2.5 digits whitespace-nowrap text-end";
const HEAD = "text-xs font-medium text-muted-foreground px-3 py-2 whitespace-nowrap";

export const EMPLOYEE_COLUMNS = (lang, canDelete) => (
  <>
    <th className={cn(HEAD, "text-start")}>{et(lang, "name")}</th>
    <th className={cn(HEAD, "text-end")}>{et(lang, "gross")}</th>
    <th className={cn(HEAD, "text-end")}>{et(lang, "sgk_employee")}</th>
    <th className={cn(HEAD, "text-end")}>{et(lang, "income_tax")}</th>
    <th className={cn(HEAD, "text-end")}>{et(lang, "net")}</th>
    <th className={cn(HEAD, "text-end")}>{et(lang, "sgk_employer")}</th>
    <th className={cn(HEAD, "text-end")}>{et(lang, "employer_cost")}</th>
    <th className={cn(HEAD, "text-center")}>{et(lang, "status")}</th>
    <th className={cn(HEAD, "text-end")} />
    {canDelete && <th className={cn(HEAD, "text-end")} />}
  </>
);

export default function EmployeeRow({ employee, calc, lang, canDelete, alertDays, onEdit, onDelete }) {
  const daysLeft = permitDaysLeft(employee.work_permit_expiry);
  const maxAlert = Math.max(...(alertDays?.length ? alertDays : [60]), 0);
  const permitWarn = daysLeft !== null && daysLeft <= maxAlert;
  const passive = employee.status === "passive";

  return (
    <tr className={cn("border-b border-border/60 last:border-0 hover:bg-secondary/20", passive && "opacity-70")}>
      <td className="px-3 py-2.5">
        <div className="font-medium text-foreground">{employee.full_name}</div>
        <div className="text-xs text-muted-foreground flex items-center gap-1.5 flex-wrap">
          {employee.position && <span>{employee.position}</span>}
          {employee.incentive_5510 && (
            <Badge variant="outline" className="text-[10px] py-0 h-4">
              {et(lang, "incentive")}
            </Badge>
          )}
          {permitWarn && (
            <span className="inline-flex items-center gap-1 text-[11px] text-traffic-amber">
              <ShieldAlert className="h-3 w-3" />
              {daysLeft < 0 ? et(lang, "permit_expired") : et(lang, "permit_warning")}
            </span>
          )}
        </div>
      </td>
      <td className={CELL}>{formatCurrency(calc.gross, 0)}</td>
      <td className={CELL}>{formatCurrency(calc.sgkEmployee, 0)}</td>
      <td className={CELL}>{formatCurrency(calc.incomeTax, 0)}</td>
      <td className={cn(CELL, "font-medium text-foreground")}>{formatCurrency(calc.net, 0)}</td>
      <td className={CELL}>{formatCurrency(calc.sgkEmployer, 0)}</td>
      <td className={cn(CELL, "font-semibold text-foreground")}>{formatCurrency(calc.employerCost, 0)}</td>
      <td className="px-3 py-2.5 text-center">
        <Badge variant={passive ? "outline" : "secondary"} className="text-[11px]">
          {passive ? et(lang, "passive") : et(lang, "active")}
        </Badge>
      </td>
      <td className="px-3 py-2.5 text-end">
        <Button variant="ghost" size="icon" onClick={() => onEdit(employee)} title={et(lang, "edit")}>
          <Pencil className="h-4 w-4" />
        </Button>
      </td>
      {canDelete && (
        <td className="px-3 py-2.5 text-end">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onDelete(employee)}
            title={et(lang, "delete_confirm")}
            className="text-destructive hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </td>
      )}
    </tr>
  );
}