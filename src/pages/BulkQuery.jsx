import React, { useCallback, useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useLang } from "@/lib/LanguageContext";
import { tq } from "@/lib/topluSorguI18n";
import { isleriDinle, isleriGetir } from "@/lib/topluSorgu";
import { useToast } from "@/components/ui/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FlaskConical } from "lucide-react";
import NewQueryCard from "@/components/bulkQuery/NewQueryCard";
import JobList from "@/components/bulkQuery/JobList";
import InvoiceTable from "@/components/bulkQuery/InvoiceTable";

// Bulk query (Toplu Sorgulama): starts a server-side job, shows live progress and the saved invoices.
export default function BulkQuery() {
  const { lang } = useLang();
  const { toast } = useToast();
  const [tab, setTab] = useState("new");
  const [companies, setCompanies] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [openId, setOpenId] = useState(null);
  const [invoiceReload, setInvoiceReload] = useState(0);

  useEffect(() => {
    (async () => {
      try {
        const page = await base44.entities.Company.filter({}, { sort: "name", limit: 1000 });
        setCompanies(page.items || []);
      } catch (e) {
        toast({ title: e.message, variant: "destructive" });
      }
    })();
  }, [toast]);

  const loadJobs = useCallback(async () => {
    try {
      setJobs(await isleriGetir());
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    }
  }, [toast]);

  // Live progress: Realtime on sorgu_isi, plus a slow poll as a fallback while something is running
  useEffect(() => {
    loadJobs();
    const stop = isleriDinle(() => {
      loadJobs();
      setInvoiceReload((k) => k + 1);
    });
    return stop;
  }, [loadJobs]);

  const running = jobs.some((j) => j.durum === "bekliyor" || j.durum === "calisiyor");
  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(loadJobs, 10000);
    return () => clearInterval(id);
  }, [running, loadJobs]);

  const companyMap = useMemo(() => Object.fromEntries(companies.map((c) => [c.id, c.name])), [companies]);

  const onStarted = (id) => {
    setOpenId(id);
    setTab("jobs");
    loadJobs();
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display font-bold text-foreground" style={{ fontSize: "clamp(1.5rem, 3vw, 2.25rem)" }}>
          {tq(lang, "bq.title")}
        </h1>
        <p className="text-muted-foreground text-sm mt-1 max-w-3xl">{tq(lang, "bq.subtitle")}</p>
      </div>

      <div className="flex items-start gap-2 rounded-md border border-traffic-amber/40 bg-traffic-amber/10 px-3 py-2 text-sm text-foreground">
        <FlaskConical className="h-4 w-4 mt-0.5 shrink-0 text-traffic-amber" />
        <span>{tq(lang, "bq.demo_banner")}</span>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="new">{tq(lang, "bq.tab_new")}</TabsTrigger>
          <TabsTrigger value="jobs">
            {tq(lang, "bq.tab_jobs")}
            {running && <span className="ms-1.5 h-2 w-2 rounded-full bg-primary animate-pulse" />}
          </TabsTrigger>
          <TabsTrigger value="invoices">{tq(lang, "bq.tab_invoices")}</TabsTrigger>
        </TabsList>
        <TabsContent value="new" className="mt-4">
          <NewQueryCard companies={companies} onStarted={onStarted} />
        </TabsContent>
        <TabsContent value="jobs" className="mt-4">
          <JobList jobs={jobs} companyMap={companyMap} openId={openId} onToggle={setOpenId} />
        </TabsContent>
        <TabsContent value="invoices" className="mt-4">
          <InvoiceTable companies={companies} companyMap={companyMap} reloadKey={invoiceReload} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
