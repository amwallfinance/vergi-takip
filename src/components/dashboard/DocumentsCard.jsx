import React from "react";
import { useLang } from "@/lib/LanguageContext";
import { formatNumber } from "@/lib/format";
import StatCard from "./StatCard";

export default function DocumentsCard({ total, byStatus }) {
  const { t } = useLang();
  const confirmed = byStatus.confirmed || 0;
  const review = byStatus.review || 0;
  const other = Math.max(total - confirmed - review, 0);
  const share = (n) => (total ? `${(n / total) * 100}%` : "0%");

  return (
    <StatCard
      title={t("dashboard.documents")}
      value={total}
      format={(v) => formatNumber(v, 0)}
      details={[
        { label: t("doc.status.confirmed"), value: formatNumber(confirmed, 0) },
        { label: t("doc.status.review"), value: formatNumber(review, 0) },
      ]}
    >
      <div className="mt-4 flex h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <span className="bg-traffic-green" style={{ width: share(confirmed) }} />
        <span className="bg-traffic-amber" style={{ width: share(review) }} />
        <span className="bg-muted-foreground/30" style={{ width: share(other) }} />
      </div>
    </StatCard>
  );
}