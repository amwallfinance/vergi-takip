import React from "react";
import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { useLang } from "@/lib/LanguageContext";
import { formatCurrency } from "@/lib/format";
import DocumentStatusBadge from "@/components/documents/DocumentStatusBadge";

export default function CompanyPanelDocuments({ items }) {
  const { t } = useLang();

  return (
    <Card className="p-5 border-border">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold text-foreground">{t("panel.recent_docs")}</h2>
        <Link to="/upload" className="text-xs text-primary hover:underline">
          {t("panel.all")}
        </Link>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground mt-3">{t("panel.no_docs")}</p>
      ) : (
        <ul className="mt-2 divide-y divide-border">
          {items.map((d) => (
            <li key={d.id} className="py-2.5 flex items-center gap-2 flex-wrap text-sm">
              <span className="font-medium">{t(`doc.types.${d.doc_type}`)}</span>
              <DocumentStatusBadge status={d.status} />
              <span className="text-xs text-muted-foreground digits">{d.doc_date || "—"}</span>
              <span className="ms-auto font-medium digits">{formatCurrency(d.total_amount || 0, 0)}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}