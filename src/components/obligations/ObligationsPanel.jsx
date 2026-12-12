import React, { useCallback, useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { useLang } from "@/lib/LanguageContext";
import { AlertTriangle, Download, Wallet } from "lucide-react";
import ObligationRow from "@/components/obligations/ObligationRow";
import PaymentDialog from "@/components/obligations/PaymentDialog";
import ObligationCalendar from "@/components/obligations/ObligationCalendar";
import { ot, statusLabel, typeLabel } from "@/lib/obligationsUi";
import {
  buildExpectedObligations,
  displayStatus,
  estimateAmounts,
  obligationKey,
  obligationTotals,
} from "@/lib/obligations";
import { formatCurrency, formatNumber } from "@/lib/format";
import moment from "moment";

export default function ObligationsPanel({ company }) {
  const { lang } = useLang();
  const { toast } = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);

  const refresh = useCallback(async () => {
    if (!company?.id) return;
    setLoading(true);
    try {
      const [settingsRes, docsRes, rentsRes, employeesRes, obligationsRes] = await Promise.all([
        base44.entities.Settings.list(),
        base44.entities.Document.filter({ company: company.id }, { limit: 500 }),
        base44.entities.RentContract.filter({ company: company.id }, { limit: 200 }),
        base44.entities.Employee.filter({ company: company.id, status: "active" }, { limit: 200 }),
        base44.entities.TaxObligation.filter({ company: company.id }, { sort: "-due_date", limit: 500 }),
      ]);

      const settingsList = Array.isArray(settingsRes) ? settingsRes : settingsRes?.items || [];
      const settings = settingsList[0] || {};
      const documents = docsRes?.items || [];
      const rents = rentsRes?.items || [];
      const employees = employeesRes?.items || [];
      let nextItems = obligationsRes?.items || [];

      const existing = new Set(nextItems.map(obligationKey));
      const missing = buildExpectedObligations({ company, settings }).filter(
        (e) => !existing.has(obligationKey(e))
      );

      if (missing.length) {
        const payload = missing.map((e) => ({
          company: company.id,
          obligation_type: e.obligation_type,
          period_month: e.period_month,
          period_year: e.period_year,
          due_date: e.due_date,
          amount_due:
            estimateAmounts({ company, settings, documents, rents, employees, period: e })[
              e.obligation_type
            ] || 0,
          penalty_amount: 0,
          paid_amount: 0,
          status: "pending",
        }));
        const created = await base44.entities.TaxObligation.bulkCreate(payload);
        nextItems = [...nextItems, ...(Array.isArray(created) ? created : [])];
      }

      setItems(nextItems);
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [company?.id, toast]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const totals = useMemo(() => obligationTotals(items), [items]);

  const sorted = useMemo(
    () =>
      [...items].sort((a, b) => {
        const rank = { overdue: 0, pending: 1, partial: 2, paid: 3 };
        const diff = rank[displayStatus(a)] - rank[displayStatus(b)];
        return diff !== 0 ? diff : String(b.due_date).localeCompare(String(a.due_date));
      }),
    [items]
  );

  const exportReport = () => {
    const header = [
      ot(lang, "type"),
      ot(lang, "period"),
      ot(lang, "due_date"),
      ot(lang, "amount"),
      ot(lang, "penalty"),
      ot(lang, "paid"),
      "Status",
      ot(lang, "notes"),
    ];
    const lines = sorted.map((o) => [
      typeLabel(lang, o.obligation_type),
      `${String(o.period_month).padStart(2, "0")}/${o.period_year}`,
      o.due_date || "",
      formatNumber(o.amount_due || 0, 2),
      formatNumber(o.penalty_amount || 0, 2),
      formatNumber(o.paid_amount || 0, 2),
      statusLabel(lang, displayStatus(o)),
      (o.notes || "").replace(/[\r\n;]+/g, " "),
    ]);
    const footer = [
      "",
      "",
      "",
      formatNumber(totals.due, 2),
      formatNumber(totals.penalties, 2),
      formatNumber(totals.paid, 2),
      "",
      "",
    ];
    const csv = [header, ...lines, footer]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(";"))
      .join("\r\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `obligations-${company?.name || "company"}-${moment().format("YYYY-MM-DD")}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (!company?.id) return null;

  return (
    <Card className="border-border overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 bg-secondary/40 border-b border-border">
        <div>
          <h2 className="font-display font-semibold text-sm text-foreground flex items-center gap-2">
            <Wallet className="h-4 w-4 text-primary" />
            {ot(lang, "title")}
          </h2>
          <p className="text-[11px] text-muted-foreground mt-0.5">{ot(lang, "subtitle")}</p>
        </div>
        <Button size="sm" variant="outline" onClick={exportReport} disabled={!items.length}>
          <Download className="h-3.5 w-3.5" />
          {ot(lang, "export")}
        </Button>
      </div>

      {totals.overdue_count > 0 && (
        <div className="flex items-start gap-2 px-4 py-2.5 border-b border-border bg-traffic-red/10">
          <AlertTriangle className="h-4 w-4 text-traffic-red mt-0.5 shrink-0" />
          <p className="text-[11px] text-foreground">
            {ot(lang, "banner")
              .replace("{count}", formatNumber(totals.overdue_count, 0))
              .replace("{amount}", formatCurrency(totals.remaining))}
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 p-4 border-b border-border">
        <Total label={ot(lang, "due")} value={formatCurrency(totals.due)} />
        <Total label={ot(lang, "paid")} value={formatCurrency(totals.paid)} tone="text-traffic-green" />
        <Total label={ot(lang, "penalties")} value={formatCurrency(totals.penalties)} tone="text-traffic-red" />
        <Total label={ot(lang, "remaining")} value={formatCurrency(totals.remaining)} tone="text-traffic-amber" />
      </div>

      {!loading && items.length > 0 && (
        <ObligationCalendar items={items} onUpdate={setEditing} />
      )}

      {loading ? (
        <div className="flex items-center justify-center py-10">
          <div className="w-6 h-6 border-4 border-secondary border-t-primary rounded-full animate-spin" />
        </div>
      ) : sorted.length === 0 ? (
        <p className="px-4 py-8 text-center text-sm text-muted-foreground">{ot(lang, "empty")}</p>
      ) : (
        <div>
          {sorted.map((o) => (
            <ObligationRow key={o.id} obligation={o} onUpdate={setEditing} />
          ))}
        </div>
      )}

      <PaymentDialog
        obligation={editing}
        open={Boolean(editing)}
        onOpenChange={(open) => !open && setEditing(null)}
        onSaved={(updated) =>
          setItems((list) => list.map((o) => (o.id === updated.id ? { ...o, ...updated } : o)))
        }
      />
    </Card>
  );
}

function Total({ label, value, tone = "text-foreground" }) {
  return (
    <div className="rounded-lg border border-border px-3 py-2">
      <div className="text-[11px] text-muted-foreground">{label}</div>
      <div className={`text-sm font-semibold digits ${tone}`}>{value}</div>
    </div>
  );
}