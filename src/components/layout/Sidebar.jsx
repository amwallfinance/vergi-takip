import React from "react";
import { NavLink } from "react-router-dom";
import { useLang } from "@/lib/LanguageContext";
import { useAuth } from "@/lib/AuthContext";
import {
  LayoutDashboard,
  Building2,
  FolderOpen,
  Inbox,
  Wallet,
  Scale,
  BarChart3,
  CheckSquare,
  Users,
  TrendingUp,
  Settings as SettingsIcon,
  UserCog,
  CreditCard,
  ScanSearch,
} from "lucide-react";
import { cn } from "@/lib/utils";

// Nav items keyed by id; `to` is the route. Items are added as their modules ship.
export const NAV = [
  { id: "dashboard", to: "/", icon: LayoutDashboard, key: "nav.dashboard", roles: ["admin", "accountant", "client"] },
  { id: "companies", to: "/companies", icon: Building2, key: "nav.companies", roles: ["admin", "accountant", "client"] },
  { id: "company_docs", to: "/company-documents", icon: FolderOpen, key: "nav.company_docs", roles: ["admin", "accountant", "client"] },
  { id: "declarations", to: "/upload", icon: Inbox, key: "nav.declarations", roles: ["admin", "accountant", "client"] },
  { id: "obligations", to: "/obligations", icon: Wallet, key: "nav.obligations", roles: ["admin", "accountant", "client"] },
  { id: "bulk_query", to: "/bulk-query", icon: ScanSearch, key: "nav.bulk_query", roles: ["admin", "accountant", "client"] },
  { id: "trial_balance", to: "/trial-balance", icon: Scale, key: "nav.trial_balance", roles: ["admin", "accountant", "client"] },
  { id: "reports", to: "/reports", icon: BarChart3, key: "nav.reports", roles: ["admin", "accountant", "client"] },
  { id: "tasks", to: "/tasks", icon: CheckSquare, key: "nav.tasks", roles: ["admin", "accountant", "client"] },
  { id: "employees", to: "/employees", icon: Users, key: "nav.employees", roles: ["admin", "accountant", "client"] },
  { id: "forecast", to: "/forecast", icon: TrendingUp, key: "nav.forecast", roles: ["admin", "accountant", "client"] },
  { id: "users", to: "/users", icon: UserCog, key: "nav.users", roles: ["admin"] },
  { id: "plans", to: "/plans", icon: CreditCard, key: "nav.plans", roles: ["admin", "accountant", "client"] },
  { id: "settings", to: "/settings", icon: SettingsIcon, key: "nav.settings", roles: ["admin"] },
];

export default function Sidebar() {
  const { t } = useLang();
  const { user } = useAuth();
  const role = user?.role || "client";

  const items = NAV.filter((n) => n.roles.includes(role));

  return (
    <aside className="hidden lg:flex print:hidden flex-col w-60 shrink-0 rail-bg border-s border-sidebar-border h-screen sticky top-0">
      <div className="h-16 flex items-center gap-2 px-5 border-b border-sidebar-border">
        <div className="h-8 w-8 rounded-md bg-primary flex items-center justify-center text-white font-bold text-sm">
          VT
        </div>
        <div className="leading-tight">
          <div className="text-white font-display font-bold text-base">{t("app.name")}</div>
          <div className="text-[11px] rail-text">{t("app.tagline")}</div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.id}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors",
                  isActive
                    ? "bg-sidebar-accent text-white font-medium"
                    : "rail-text hover:bg-sidebar-accent/60 hover:text-white"
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{t(item.key)}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-sidebar-border p-3">
        <div className="flex items-center gap-2 px-1">
          <div className="h-8 w-8 rounded-full bg-sidebar-accent flex items-center justify-center text-white text-xs font-semibold">
            {(user?.full_name || user?.email || "?").charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-white text-xs font-medium truncate">{user?.full_name || user?.email}</div>
            <div className="rail-text text-[11px]">{t(`role.${role}`)}</div>
          </div>
        </div>
      </div>
    </aside>
  );
}