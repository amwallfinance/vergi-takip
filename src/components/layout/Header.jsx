import React, { useState } from "react";
import { useNavigate, NavLink } from "react-router-dom";
import { useLang } from "@/lib/LanguageContext";
import { useAuth } from "@/lib/AuthContext";
import LanguageSwitcher from "@/components/layout/LanguageSwitcher";
import InstallAppButton from "@/components/layout/InstallAppButton";
import { NAV } from "@/components/layout/Sidebar";
import { Search, Menu, LogOut, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetClose,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

export default function Header() {
  const { t } = useLang();
  const { user, logout } = useAuth();
  const role = user?.role || "client";
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const items = NAV.filter((n) => n.roles.includes(role));

  const onSearch = (e) => {
    e.preventDefault();
    navigate(`/companies?q=${encodeURIComponent(q)}`);
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-card border-b border-border flex items-center gap-3 px-4 lg:px-6 print:hidden">
      {/* Mobile menu */}
      <Sheet>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="lg:hidden">
            <Menu className="h-5 w-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side="start" className="rail-bg border-sidebar-border w-72 p-0">
          <div className="h-16 flex items-center gap-2 px-5 border-b border-sidebar-border">
            <div className="h-8 w-8 rounded-md bg-primary flex items-center justify-center text-white font-bold text-sm">
              VT
            </div>
            <div className="leading-tight">
              <div className="text-white font-display font-bold text-base">{t("app.name")}</div>
              <div className="text-[11px] rail-text">{t("app.tagline")}</div>
            </div>
            <SheetClose asChild className="ms-auto">
              <Button variant="ghost" size="icon" className="text-rail-foreground hover:bg-sidebar-accent">
                <X className="h-5 w-5" />
              </Button>
            </SheetClose>
          </div>
          <nav className="py-3 px-2 space-y-0.5">
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <SheetClose asChild key={item.id}>
                  <NavLink
                    to={item.to}
                    end={item.to === "/"}
                    className={({ isActive }) =>
                      cn(
                        "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm",
                        isActive
                          ? "bg-sidebar-accent text-white font-medium"
                          : "rail-text hover:bg-sidebar-accent/60 hover:text-white"
                      )
                    }
                  >
                    <Icon className="h-4 w-4" />
                    <span>{t(item.key)}</span>
                  </NavLink>
                </SheetClose>
              );
            })}
          </nav>
        </SheetContent>
      </Sheet>

      {/* Search */}
      <form onSubmit={onSearch} className="hidden sm:block relative max-w-sm flex-1">
        <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("common.search")}
          className="ps-9 h-9 bg-secondary border-0 focus-visible:ring-1"
        />
      </form>

      <div className="flex-1 sm:hidden" />

      {/* Live tax status pill (neutral until compliance engine ships) */}
      <div className="hidden md:flex items-center gap-2 px-3 h-9 rounded-full bg-secondary text-xs font-medium text-muted-foreground">
        <span className="h-2 w-2 rounded-full bg-muted-foreground/50" />
        <span>{t("dashboard.signal.pending")}</span>
      </div>

      <InstallAppButton />

      <LanguageSwitcher />

      <Button
        variant="ghost"
        size="icon"
        onClick={() => logout()}
        title={t("common.close")}
        className="text-muted-foreground"
      >
        <LogOut className="h-5 w-5" />
      </Button>
    </header>
  );
}