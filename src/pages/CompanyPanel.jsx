import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Building2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useLang } from "@/lib/LanguageContext";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import CompanyPanelMetrics from "@/components/companyPanel/CompanyPanelMetrics";
import CompanyPanelDeadlines from "@/components/companyPanel/CompanyPanelDeadlines";
import CompanyPanelDocuments from "@/components/companyPanel/CompanyPanelDocuments";
import CompanyPanelTasks from "@/components/companyPanel/CompanyPanelTasks";
import CompanyWorkplaces from "@/components/companyPanel/CompanyWorkplaces";
import ClientLoginDialog from "@/components/companyPanel/ClientLoginDialog";

const TYPE_KEY = {
  kurumlar: "company.type.kurumlar",
  sahis_bilanco: "company.type.sahis_bilanco",
  sahis_isletme: "company.type.sahis_isletme",
};

export default function CompanyPanel() {
  const { id } = useParams();
  const { t, dir } = useLang();
  const BackIcon = dir === "rtl" ? ArrowRight : ArrowLeft;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    setLoading(true);
    base44.functions
      .invoke("getCompanyPanel", { company_id: id })
      .then((res) => {
        if (!alive) return;
        if (res.data?.error) throw new Error(res.data.error);
        setData(res.data);
      })
      .catch((e) => {
        if (alive) setError(e?.response?.data?.error || e.message);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [id]);

  useEffect(() => {
    if (loading || !error) return;
    const meta = document.createElement("meta");
    meta.name = "prerender-status-code";
    meta.content = "404";
    document.head.appendChild(meta);
    return () => meta.remove();
  }, [loading, error]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="w-8 h-8 border-4 border-secondary border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="p-10 text-center border-border">
        <Building2 className="h-10 w-10 mx-auto text-muted-foreground/40" />
        <p className="mt-3 text-muted-foreground">{t("panel.not_found")}</p>
        <Button asChild variant="outline" className="mt-4">
          <Link to="/companies">{t("company.title")}</Link>
        </Button>
      </Card>
    );
  }

  const { company, metrics, deadlines, documents, tasks } = data;

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <Button asChild variant="ghost" size="icon" className="mt-1 shrink-0">
            <Link to="/companies">
              <BackIcon className="h-4 w-4" />
            </Link>
          </Button>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1
                className="font-display font-bold text-foreground truncate"
                style={{ fontSize: "clamp(1.3rem, 2.5vw, 1.9rem)" }}
              >
                {company.name}
              </h1>
              <Badge variant={company.status === "active" ? "default" : "secondary"}>
                {company.status === "active" ? t("common.active") : t("common.passive")}
              </Badge>
            </div>
            <p className="text-muted-foreground text-sm mt-1 digits">
              VKN {company.vkn} · {t(TYPE_KEY[company.company_type] || company.company_type)} ·{" "}
              {company.tax_office || "—"}
            </p>
          </div>
        </div>

        <ClientLoginDialog companyId={id} />
      </div>

      <CompanyPanelMetrics metrics={metrics} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <CompanyPanelDeadlines items={deadlines} />
        <CompanyPanelTasks items={tasks} />
      </div>

      <CompanyWorkplaces companyId={id} />

      <CompanyPanelDocuments items={documents} />
    </div>
  );
}