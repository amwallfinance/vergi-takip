import React from "react";
import { Link } from "react-router-dom";
import {
  LayoutDashboard,
  Clock,
  ShieldAlert,
  FileCheck2,
  Wallet,
  TrendingUp,
  Users,
  CalendarCheck,
  Gauge,
  Coins,
  Scale,
  BadgePercent,
  Settings2,
  Table2,
  ListTree,
  ArrowLeftRight,
} from "lucide-react";
import { useLang } from "@/lib/LanguageContext";
import { useAuth } from "@/lib/AuthContext";
import { rt } from "@/lib/reportsI18n";

const GROUPS = [
  {
    key: "rep.group.monitoring",
    items: [
      { title: "rep.compliance", desc: "rep.compliance_desc", path: "/", icon: LayoutDashboard },
      { title: "rep.late", desc: "rep.late_desc", path: "/reports/late", icon: Clock },
      { title: "rep.findings", desc: "rep.findings_desc", path: "/reports/findings", icon: ShieldAlert },
    ],
  },
  {
    key: "rep.group.declarations",
    items: [{ title: "rep.r1", path: "/reports/declarations", icon: FileCheck2 }],
  },
  {
    key: "rep.group.obligations",
    items: [
      { title: "rep.r2", path: "/reports/cost", icon: Wallet },
      { title: "rep.r7", path: "/reports/effective", icon: TrendingUp },
      { title: "rep.r11", path: "/reports/forecast", icon: CalendarCheck },
    ],
  },
  {
    key: "rep.group.analysis",
    items: [
      { title: "rep.r8", path: "/reports/devreden", icon: Gauge },
      { title: "rep.r9", path: "/reports/purchase-sales", icon: Scale },
      { title: "rep.r10", path: "/reports/yoy", icon: TrendingUp },
    ],
  },
  {
    key: "rep.group.payroll",
    items: [
      { title: "rep.r3", path: "/reports/payroll", icon: Users, roles: ["admin", "accountant", "client"] },
      { title: "rep.r12", path: "/reports/payroll-indicators", icon: BadgePercent, roles: ["admin", "accountant", "client"] },
      { title: "rep.r13", path: "/reports/incentives", icon: Coins, roles: ["admin", "accountant", "client"] },
    ],
  },
  {
    key: "rep.group.mizan",
    items: [
      { title: "rep.mizan.upload", desc: "rep.mizan.upload_desc", path: "/mizan", icon: Table2 },
      { title: "rep.mizan.view", desc: "rep.mizan.view_desc", path: "/reports/mizan", icon: ListTree },
      { title: "rep.mizan.recon", desc: "rep.mizan.recon_desc", path: "/reports/mizan-recon", icon: ArrowLeftRight },
      { title: "rep.mizan.ratios", desc: "rep.mizan.ratios_desc", path: "/reports/mizan-ratios", icon: Gauge },
    ],
  },
  {
    key: "rep.group.yearend",
    items: [
      { title: "rep.r14", path: "/reports/reconcile", icon: CalendarCheck },
      { title: "rep.r15", path: "/reports/withholding", icon: Users },
    ],
  },
];

export default function Reports() {
  const { lang } = useLang();
  const { user } = useAuth();
  const role = user?.role || "client";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-foreground text-2xl">{rt(lang, "rep.title")}</h1>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{rt(lang, "rep.subtitle")}</p>
        </div>
        {role === "admin" && (
          <Link
            to="/reports/settings"
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium text-foreground hover:bg-secondary"
          >
            <Settings2 className="h-4 w-4" />
            {rt(lang, "rep.set.title")}
          </Link>
        )}
      </div>

      {GROUPS.map((group) => {
        const items = group.items.filter((item) => !item.roles || item.roles.includes(role));
        if (!items.length) return null;
        return (
          <section key={group.key} className="space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {rt(lang, group.key)}
            </h2>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {items.map((report) => {
                const Icon = report.icon;
                return (
                  <Link
                    key={report.title}
                    to={report.path}
                    className="group flex items-start gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-secondary/40"
                  >
                    <span className="rounded-lg bg-primary/10 p-2 text-primary">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-foreground">{rt(lang, report.title)}</span>
                      {report.desc && (
                        <span className="mt-0.5 block text-xs text-muted-foreground">{rt(lang, report.desc)}</span>
                      )}
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}