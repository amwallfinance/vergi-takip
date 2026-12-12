import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Building2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useLang } from "@/lib/LanguageContext";
import { useAuth } from "@/lib/AuthContext";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatNumber } from "@/lib/format";
import { DECLARATION_TYPES } from "@/lib/documents";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import HeroPanel from "@/components/dashboard/HeroPanel";
import DocumentsCard from "@/components/dashboard/DocumentsCard";
import TasksCard from "@/components/dashboard/TasksCard";
import BreakdownCard from "@/components/dashboard/BreakdownCard";
import DeadlinesTable from "@/components/dashboard/DeadlinesTable";
import CompanyCard from "@/components/dashboard/CompanyCard";
import DashboardSkeleton from "@/components/dashboard/DashboardSkeleton";
import MonthlyTaxTable from "@/components/dashboard/MonthlyTaxTable";

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

export default function Home() {
  const { t } = useLang();
  const { user } = useAuth();
  const role = user?.role || "client";
  const canCreate = ["admin", "accountant", "client"].includes(role);

  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [companyFilter, setCompanyFilter] = useState("all");

  useEffect(() => {
    (async () => {
      const year = new Date().getFullYear();
      const today = new Date().toISOString().slice(0, 10);

      try {
        const [
          cPage,
          byCompanyAgg,
          monthAgg,
          statusAgg,
          typeAgg,
          tasksAgg,
          openTasks,
          overdueTasks,
          obligations,
          declarations,
        ] = await Promise.all([
            base44.entities.Company.filter({}, { sort: "-created_date", limit: 100 }),
            base44.entities.Document.aggregate({
              groupBy: "company",
              sum: ["net_amount", "kdv_amount"],
            }),
            base44.entities.Document.aggregate({
              query: { period_year: year },
              groupBy: "period_month",
              sum: ["net_amount", "kdv_amount"],
            }),
            base44.entities.Document.aggregate({ groupBy: "status" }),
            base44.entities.Document.aggregate({ groupBy: "doc_type" }),
            base44.entities.Task.aggregate({ query: { status: { $ne: "done" } }, groupBy: "company" }),
            base44.entities.Task.count({ status: { $ne: "done" } }),
            base44.entities.Task.count({ status: { $ne: "done" }, due_date: { $lt: today } }),
            base44.entities.TaxObligation.filter(
              { status: { $ne: "paid" } },
              { sort: "due_date", limit: 200 }
            ),
            base44.entities.Document.filter(
              { doc_type: { $in: DECLARATION_TYPES }, period_year: year },
              { limit: 500 }
            ),
          ]);

        const companies = cPage.items || [];
        const companyNames = {};
        companies.forEach((c) => {
          companyNames[c.id] = c.name;
        });

        const perCompany = {};
        companies.forEach((c) => {
          perCompany[c.id] = { base: 0, vat: 0, docs: 0, tasks: 0, deadline: null };
        });
        (byCompanyAgg.rows || []).forEach((r) => {
          if (!perCompany[r.company]) return;
          perCompany[r.company].base = num(r.sum_net_amount);
          perCompany[r.company].vat = num(r.sum_kdv_amount);
          perCompany[r.company].docs = num(r.count);
        });
        (tasksAgg.rows || []).forEach((r) => {
          if (perCompany[r.company]) perCompany[r.company].tasks = num(r.count);
        });

        const unpaid = obligations.items || [];
        unpaid.forEach((o) => {
          if (perCompany[o.company] && !perCompany[o.company].deadline) {
            perCompany[o.company].deadline = o;
          }
        });

        const monthMap = {};
        (monthAgg.rows || []).forEach((r) => {
          monthMap[r.period_month] = { base: num(r.sum_net_amount), vat: num(r.sum_kdv_amount) };
        });
        const currentMonth = new Date().getMonth() + 1;
        const trend = Array.from({ length: currentMonth }, (_, i) => ({
          month: i + 1,
          base: monthMap[i + 1]?.base || 0,
          vat: monthMap[i + 1]?.vat || 0,
        }));

        const byStatus = {};
        let docTotal = 0;
        (statusAgg.rows || []).forEach((r) => {
          byStatus[r.status] = num(r.count);
          docTotal += num(r.count);
        });

        const types = (typeAgg.rows || [])
          .map((r) => ({ type: r.doc_type, count: num(r.count) }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 6);

        const base = Object.values(perCompany).reduce((s, c) => s + c.base, 0);
        const vat = Object.values(perCompany).reduce((s, c) => s + c.vat, 0);
        const remaining = unpaid.reduce(
          (s, o) => s + num(o.amount_due) + num(o.penalty_amount) - num(o.paid_amount),
          0
        );

        const sortedCompanies = [...companies].sort(
          (a, b) => perCompany[b.id].base - perCompany[a.id].base
        );

        setOverview({
          companies: sortedCompanies,
          companyNames,
          declarations: declarations.items || [],
          perCompany,
          trend,
          types,
          byStatus,
          docTotal,
          deadlines: unpaid.slice(0, 8),
          totals: {
            base,
            vat,
            remaining: Math.max(remaining, 0),
            openTasks: num(openTasks),
            overdueTasks: num(overdueTasks),
          },
        });
      } catch (e) {
        setOverview(null);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const name = user?.full_name?.split(" ")[0] || user?.email?.split("@")[0] || "";

  return (
    <div className="space-y-6">
      <DashboardHeader name={name} canCreate={canCreate} />

      {loading ? (
        <DashboardSkeleton />
      ) : !overview || overview.companies.length === 0 ? (
        <Card className="mx-auto max-w-md border-border p-10 text-center">
          <Building2 className="mx-auto h-12 w-12 text-muted-foreground/40" />
          <p className="mt-4 text-muted-foreground">{t("dashboard.no_companies")}</p>
          {canCreate && (
            <Button asChild className="mt-5">
              <Link to="/companies">{t("company.add")}</Link>
            </Button>
          )}
        </Card>
      ) : (
        <div className="space-y-6">
          <HeroPanel
            base={overview.totals.base}
            vat={overview.totals.vat}
            remaining={overview.totals.remaining}
            trend={overview.trend}
          />

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="lg:col-span-3">
              <DocumentsCard total={overview.docTotal} byStatus={overview.byStatus} />
            </div>
            <div className="lg:col-span-3">
              <TasksCard open={overview.totals.openTasks} overdue={overview.totals.overdueTasks} />
            </div>
            <div className="lg:col-span-6">
              <BreakdownCard rows={overview.types} total={overview.docTotal} />
            </div>
          </div>

          <MonthlyTaxTable
            companies={overview.companies}
            declarations={overview.declarations}
            selected={companyFilter}
            onSelect={setCompanyFilter}
          />

          <DeadlinesTable obligations={overview.deadlines} companyNames={overview.companyNames} />

          <section>
            <div className="mb-3 flex items-baseline gap-2">
              <h2 className="text-[15px] font-semibold text-foreground">{t("dashboard.companies")}</h2>
              <span className="digits rounded-full bg-secondary px-2 py-0.5 text-xs text-muted-foreground">
                {formatNumber(overview.companies.length, 0)}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {overview.companies.map((c) => (
                <CompanyCard key={c.id} company={c} stats={overview.perCompany[c.id]} />
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}