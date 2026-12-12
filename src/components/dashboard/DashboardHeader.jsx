import React from "react";
import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLang } from "@/lib/LanguageContext";

export default function DashboardHeader({ name, canCreate }) {
  const { t } = useLang();

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1
          className="font-display font-semibold leading-tight tracking-tight text-foreground"
          style={{ fontSize: "clamp(1.5rem, 2.4vw, 1.9rem)" }}
        >
          {t("dashboard.welcome")}, {name}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("dashboard.overview")}</p>
      </div>
      {canCreate && (
        <Button asChild className="w-full rounded-lg sm:w-auto">
          <Link to="/companies">
            <Plus className="h-4 w-4" />
            {t("company.add")}
          </Link>
        </Button>
      )}
    </div>
  );
}