import React from "react";
import { useLang } from "@/lib/LanguageContext";
import { formatNumber } from "@/lib/format";
import StatCard from "./StatCard";

export default function TasksCard({ open, overdue }) {
  const { t } = useLang();

  return (
    <StatCard
      title={t("dashboard.open_tasks")}
      value={open}
      format={(v) => formatNumber(v, 0)}
      tone={overdue > 0 ? "amber" : "primary"}
      details={[
        {
          label: t("dashboard.overdue"),
          value: formatNumber(overdue, 0),
          tone: overdue > 0 ? "red" : undefined,
        },
      ]}
    />
  );
}