import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeftRight, Gauge, ListTree } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/components/ui/use-toast";
import { useLang } from "@/lib/LanguageContext";
import { mt } from "@/lib/mizanUi";
import MizanUploadForm from "@/components/mizan/MizanUploadForm";
import MizanDocList from "@/components/mizan/MizanDocList";
import { extractDeclarationAll, deleteDeclaration } from "@/lib/declarations";

const YEARS = [0, 1, 2, 3].map((offset) => new Date().getFullYear() - offset);

export default function Mizan() {
  const { lang } = useLang();
  const { toast } = useToast();
  const [companies, setCompanies] = useState([]);
  const [docs, setDocs] = useState([]);
  const [year, setYear] = useState(new Date().getFullYear());
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const page = await base44.entities.TaxDocument
      .filter({ doc_type: "MIZAN", period_year: year }, { sort: "-period_month", limit: 200 })
      .catch(() => ({ items: [] }));
    setDocs(page.items || []);
    setLoading(false);
  }, [year]);

  useEffect(() => {
    base44.entities.Company.filter({}, { sort: "name", limit: 200 })
      .then((page) => setCompanies(page.items || []))
      .catch(() => setCompanies([]));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const refreshRow = (updated) =>
    setDocs((list) => list.map((doc) => (doc.id === updated.id ? { ...doc, ...updated } : doc)));

  const handleExtract = async (doc) => {
    setBusy(true);
    try {
      await extractDeclarationAll(doc.id, "MIZAN");
      await load();
      toast({ title: mt(lang, "upload.done") });
    } catch (error) {
      toast({ title: error.message, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const handleCorrection = async (doc) => {
    setBusy(true);
    try {
      const updated = await base44.entities.TaxDocument.update(doc.id, {
        duplicate_action: "correction",
        is_correction: true,
        supersedes: doc.duplicate_of,
      });
      refreshRow(updated);
      await extractDeclarationAll(doc.id, "MIZAN");
      await load();
    } catch (error) {
      toast({ title: error.message, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const handleDuplicateReject = async (doc) => {
    setBusy(true);
    try {
      const updated = await base44.entities.TaxDocument.update(doc.id, {
        duplicate_action: "duplicate",
        status: "rejected",
      });
      refreshRow(updated);
    } catch (error) {
      toast({ title: error.message, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (doc) => {
    setBusy(true);
    try {
      await deleteDeclaration(doc);
      await load();
      toast({ title: mt(lang, "list.deleted") });
    } catch (error) {
      toast({ title: error.message, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const REPORTS = [
    { title: "nav.view", path: "/reports/mizan", icon: ListTree },
    { title: "nav.recon", path: "/reports/mizan-recon", icon: ArrowLeftRight },
    { title: "nav.ratios", path: "/reports/mizan-ratios", icon: Gauge },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-foreground">{mt(lang, "title")}</h1>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-muted-foreground">{mt(lang, "subtitle")}</p>
      </div>

      <Card className="space-y-4 border-border p-5">
        <h2 className="font-display text-base font-semibold text-foreground">{mt(lang, "upload.title")}</h2>
        <MizanUploadForm companies={companies} onDone={load} />
      </Card>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {REPORTS.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.path}
              to={item.path}
              className="flex items-start gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-secondary/40"
            >
              <span className="rounded-lg bg-primary/10 p-2 text-primary">
                <Icon className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-foreground">{mt(lang, item.title)}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{mt(lang, `${item.title}Desc`)}</span>
              </span>
            </Link>
          );
        })}
      </div>

      <Card className="overflow-hidden border-border">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
          <h2 className="font-display text-base font-semibold text-foreground">
            {mt(lang, "list.title")}
            <span className="ms-2 text-xs font-normal text-muted-foreground">({docs.length})</span>
          </h2>
          <Select value={String(year)} onValueChange={(value) => setYear(Number(value))}>
            <SelectTrigger className="h-8 w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {YEARS.map((item) => (
                <SelectItem key={item} value={String(item)}>
                  {item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {loading ? (
          <div className="p-10 text-center text-sm text-muted-foreground">…</div>
        ) : (
          <MizanDocList
            docs={docs}
            companies={companies}
            busy={busy}
            onExtract={handleExtract}
            onDelete={handleDelete}
            onCorrection={handleCorrection}
            onDuplicateReject={handleDuplicateReject}
          />
        )}
      </Card>

    </div>
  );
}