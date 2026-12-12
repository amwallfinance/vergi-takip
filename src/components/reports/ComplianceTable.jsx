import React from "react";
import { Link } from "react-router-dom";
import { useLang } from "@/lib/LanguageContext";
import { rt } from "@/lib/reportsI18n";
import { shortType } from "@/lib/taxTypes";
import { fmtDate } from "@/lib/reportPeriods";

const CHIP = {
  approved: "bg-traffic-green/15 text-traffic-green",
  draft: "bg-brass/25 text-brass-deep",
  needs_type: "bg-primary/12 text-primary",
  missing: "bg-destructive/12 text-destructive",
  late: "bg-destructive text-white",
};

const LABEL = {
  approved: "rep.board.approved",
  draft: "rep.board.draft",
  needs_type: "rep.board.needs_type",
  missing: "rep.missing",
  late: "rep.board.late",
};

function Cell({ state, docId, deadline }) {
  const { lang } = useLang();
  const title = deadline ? `${rt(lang, "rep.board.deadline")}: ${deadline}` : "";

  if (state === "na") {
    return <span className="block text-center text-[13px] text-ink-muted/50">–</span>;
  }

  return (
    <Link
      to={docId ? `/declarations/${docId}` : "/upload"}
      title={title}
      className={`mx-auto inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs font-medium transition-opacity hover:opacity-80 ${CHIP[state] || CHIP.missing}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {rt(lang, LABEL[state] || "rep.missing")}
    </Link>
  );
}

export default function ComplianceTable({ columns = [], rows = [], onOpenCompany }) {
  const { lang } = useLang();

  return (
    <div className="lux-up overflow-hidden rounded-[20px] border border-paper-line bg-paper shadow-[0_30px_60px_-30px_rgba(0,0,0,0.55)]">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-brass">
              <th className="sticky start-0 top-0 z-20 w-[280px] min-w-[200px] bg-paper px-5 py-4 text-start text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                {rt(lang, "rep.company")}
              </th>
              {columns.map((column) => (
                <th
                  key={column.id || column.doc_type}
                  className="sticky top-0 z-10 min-w-[96px] bg-paper px-2 py-4 text-center text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted whitespace-nowrap"
                  title={column.title_tr || column.doc_type}
                >
                  {shortType(column.doc_type)}
                </th>
              ))}
              <th className="sticky top-0 z-10 bg-paper px-5 py-4 text-end text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted whitespace-nowrap">
                {rt(lang, "rep.board.approved")}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const total = row.cells.length || 0;
              const pct = total ? Math.round((row.approvedCount / total) * 100) : 0;
              return (
                <tr
                  key={row.company.id}
                  className="lux-up border-b border-paper-line bg-paper transition-colors last:border-0 odd:bg-paper even:bg-paper-alt/50 hover:bg-paper-alt"
                  style={{ animationDelay: `${Math.min(index, 12) * 25}ms` }}
                >
                  <td className="sticky start-0 z-10 h-16 bg-inherit px-5">
                    {onOpenCompany ? (
                      <button
                        type="button"
                        onClick={() => onOpenCompany(row.company)}
                        className="text-start text-[15px] font-semibold text-ink hover:text-brass-deep"
                      >
                        {row.company.name}
                      </button>
                    ) : (
                      <Link
                        to={`/companies/${row.company.id}`}
                        className="text-[15px] font-semibold text-ink hover:text-brass-deep"
                      >
                        {row.company.name}
                      </Link>
                    )}
                    {row.company.vkn && (
                      <div className="digits mt-0.5 text-[11px] text-ink-muted" dir="ltr">
                        {row.company.vkn}
                      </div>
                    )}
                  </td>
                  {row.cells.map((cell) => (
                    <td key={`${row.company.id}-${cell.column.doc_type}`} className="px-2 text-center">
                      <Cell
                        state={cell.state}
                        docId={cell.doc?.id}
                        deadline={fmtDate(cell.deadline)}
                      />
                    </td>
                  ))}
                  <td className="px-5 py-3 whitespace-nowrap">
                    <div className="flex items-baseline justify-end gap-1">
                      <span className="font-lux digits text-2xl font-medium leading-none text-brass-deep">
                        {row.approvedCount}
                      </span>
                      <span className="digits text-[13px] text-ink-muted">/ {total}</span>
                    </div>
                    <div className="ms-auto mt-1.5 h-[3px] w-16 overflow-hidden rounded-full bg-paper-line">
                      <div className="h-full rounded-full bg-brass" style={{ width: `${pct}%` }} />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-paper-line px-5 py-3 text-[12px] text-ink-muted">
        {Object.keys(CHIP).map((state) => (
          <span key={state} className="inline-flex items-center gap-1.5">
            <span
              className={`h-1.5 w-1.5 rounded-full ${state === "late" ? "bg-destructive" : "bg-current"}`}
              aria-hidden="true"
            />
            {rt(lang, LABEL[state])}
          </span>
        ))}
      </div>
    </div>
  );
}