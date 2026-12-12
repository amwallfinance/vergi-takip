import React from "react";
import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useLang } from "@/lib/LanguageContext";

const PRIORITY_VARIANT = { high: "destructive", medium: "default", low: "secondary" };

export default function CompanyPanelTasks({ items }) {
  const { t } = useLang();

  return (
    <Card className="p-5 border-border">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold text-foreground">{t("panel.open_tasks")}</h2>
        <Link to="/tasks" className="text-xs text-primary hover:underline">
          {t("panel.all")}
        </Link>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground mt-3">{t("panel.no_tasks")}</p>
      ) : (
        <ul className="mt-2 divide-y divide-border">
          {items.map((task) => (
            <li key={task.id} className="py-2.5 flex items-center gap-2 flex-wrap text-sm">
              <span className="font-medium text-foreground">{task.title}</span>
              <Badge variant={PRIORITY_VARIANT[task.priority] || "outline"} className="text-[10px]">
                {t(`tasks.priority.${task.priority}`)}
              </Badge>
              <span className="ms-auto text-xs text-muted-foreground digits">{task.due_date || "—"}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}