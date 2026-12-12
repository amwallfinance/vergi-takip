import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useLang } from "@/lib/LanguageContext";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Landmark, ReceiptText, Upload, Wallet } from "lucide-react";
import MetricCard from "@/components/forecast/MetricCard";
import ForecastBreakdown from "@/components/forecast/ForecastBreakdown";
import { computeForecast } from "@/lib/forecast";
import { ft } from "@/lib/forecastUi";
import { at, monthName } from "@/lib/auditUi";
import { formatCurrency } from "@/lib/format";

export default function Forecast() {
  const { lang } = useLang();
  const { toast } = useToast();
  const now = new Date();

  const [companies, setCompanies] = useState([]);
  const [companyId, setCompanyId] = useState("");
  const [settings, setSettings] = useState(null);
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [documents, setDocuments] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [page, settingsList] = await Promise.all([
          base44.entities.Company.filter({}, { sort: "name", limit: 200 }),
          base44.entities.Settings.list().catch(() => []),
        ]);
        const list = page.items || [];
        setCompanies(list);
        const settingsArr = Array.isArray(settingsList) ? settingsList : settingsList?.items || [];
        setSettings(settingsArr[0] || null);
        const wanted = new URLSearchParams(window.location.search).get("company");
        setCompanyId(list.some((c) => c.id === wanted) ? wanted : list[0]?.id || "");
      } catch (e) {
        toast({ title: e.message, variant: "destructive" });
      } finally {
        setLoading(false);
      }
    })();
  }, [toast]);

  useEffect(() => {
    if (!companyId) {
      setDocuments([]);
      setContracts([]);
      return;
    }
    (async () => {
      setLoading(true);
      try {
        const [docPage, contractPage] = await Promise.all([
          base44.entities.Document.filter(
            { company: companyId, period_month: Number(month), period_year: Number(year) },
            { sort: "-created_date", limit: 300 }
          ),
          base44.entities.RentContract.filter({ company: companyId }, { limit: 100 }),
        ]);
        setDocuments(docPage.items || []);
        setContracts(contractPage.items || []);
      } catch (e) {
        toast({ title: e.message, variant: "destructive" });
      } finally {
        setLoading(false);
      }
    })();
  }, [companyId, month, year, toast]);

  const company = companies.find((c) => c.id === companyId) || null;
  const confirmed = useMemo(() => documents.filter((d) => d.status === "confirmed"), [documents]);
  const pendingCount = documents.length - confirmed.length;

  const data = useMemo(
    () => computeForecast({ company, documents: confirmed, rentContracts: contracts, settings }),
    [company, confirmed, contracts, settings]
  );

  const yearOptions = [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display font-bold text-foreground" style={{ fontSize: "clamp(1.5rem, 3vw, 2.25rem)" }}>
          {ft(lang, "title")}
        </h1>
        <p className="text-muted-foreground text-sm mt-1">{ft(lang, "subtitle")}</p>
      </div>

      <Card className="p-5 border-border">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <div className="space-y-1.5 lg:col-span-2">
            <Label>{at(lang, "company")}</Label>
            <Select value={companyId} onValueChange={setCompanyId} disabled={loading}>
              <SelectTrigger>
                <SelectValue placeholder={at(lang, "no_company")} />
              </SelectTrigger>
              <SelectContent>
                {companies.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>{at(lang, "month")}</Label>
            <Select value={String(month)} onValueChange={(v) => setMonth(Number(v))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                  <SelectItem key={m} value={String(m)}>
                    {monthName(lang, m)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>{at(lang, "year")}</Label>
            <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Array.from(new Set([...yearOptions, Number(year)])).sort().map((y) => (
                  <SelectItem key={y} value={String(y)}>
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </Card>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="w-8 h-8 border-4 border-secondary border-t-primary rounded-full animate-spin" />
        </div>
      ) : !company ? (
        <Card className="p-10 text-center border-border">
          <p className="text-sm text-muted-foreground">{at(lang, "no_company")}</p>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <MetricCard
              label={ft(lang, "kdv_payable")}
              value={formatCurrency(data.kdvPayable)}
              hint={`${ft(lang, "kdv_output")} − ${ft(lang, "kdv_input")}`}
              tone="primary"
              icon={ReceiptText}
            />
            <MetricCard
              label={ft(lang, "stopaj")}
              value={formatCurrency(data.rentStopaj)}
              hint={data.rentSource === "contracts" ? ft(lang, "from_contracts") : data.rentSource === "documents" ? ft(lang, "from_documents") : "—"}
              tone="amber"
              icon={Landmark}
            />
            <MetricCard
              label={ft(lang, "income_tax")}
              value={formatCurrency(data.estimatedTax)}
              hint={`${ft(lang, "profit")}: ${formatCurrency(data.profit)}`}
              tone="default"
              icon={Wallet}
            />
            <MetricCard
              label={ft(lang, "total")}
              value={formatCurrency(data.total)}
              hint={ft(lang, "estimate_note")}
              tone="red"
              icon={Landmark}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-muted-foreground digits">
              {confirmed.length} {ft(lang, "docs_confirmed")}
              {pendingCount > 0 && ` · ${pendingCount} ${ft(lang, "docs_pending")}`}
            </div>
            <Button asChild variant="outline" size="sm">
              <Link to="/upload">
                <Upload className="h-3.5 w-3.5" />
                {ft(lang, "upload")}
              </Link>
            </Button>
          </div>

          {confirmed.length === 0 ? (
            <Card className="p-10 text-center border-border">
              <p className="font-medium text-foreground">{ft(lang, "no_docs")}</p>
              <p className="text-sm text-muted-foreground mt-1">{ft(lang, "no_docs_hint")}</p>
              <Button asChild className="mt-4">
                <Link to="/upload">{ft(lang, "upload")}</Link>
              </Button>
            </Card>
          ) : (
            <ForecastBreakdown data={data} />
          )}
        </>
      )}
    </div>
  );
}