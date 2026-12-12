import React, { useCallback, useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { Card } from "@/components/ui/card";
import { Inbox } from "lucide-react";
import DeclarationDropzone from "@/components/declarations/DeclarationDropzone";
import UploadProgress from "@/components/declarations/UploadProgress";
import DeclarationFilters from "@/components/declarations/DeclarationFilters";
import DeclarationRow from "@/components/declarations/DeclarationRow";
import DeclarationBulkBar from "@/components/declarations/DeclarationBulkBar";
import { Checkbox } from "@/components/ui/checkbox";
import {
  MAX_FILE_MB,
  classifyDeclaration,
  createDeclaration,
  deleteDeclaration,
  extractDeclarationAll,
  findReupload,
} from "@/lib/declarations";
import { fileFingerprint } from "@/lib/documents";
import { listWorkplaces } from "@/lib/workplace";
import { dt } from "@/lib/declI18n";
import { useLang } from "@/lib/LanguageContext";

export default function DeclarationInbox() {
  const { lang } = useLang();
  const { toast } = useToast();
  const [docs, setDocs] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [workplaces, setWorkplaces] = useState([]);
  const [filters, setFilters] = useState({
    company: "all",
    status: "all",
    type: "all",
    workplace: "all",
    year: "all",
    month: "all",
  });
  const [queue, setQueue] = useState([]);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState([]);

  const loadDocs = useCallback(async () => {
    const query = {};
    if (filters.company !== "all") query.company = filters.company;
    if (filters.status !== "all") query.status = filters.status;
    if (filters.type !== "all") query.doc_type = filters.type;
    if (filters.workplace && filters.workplace !== "all") query.workplace = filters.workplace;
    if (filters.year !== "all") query.period_year = Number(filters.year);
    if (filters.month !== "all") query.period_month = Number(filters.month);
    try {
      const page = await base44.entities.TaxDocument.filter(query, { sort: "-created_date", limit: 50 });
      setDocs(page.items || []);
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [filters, toast]);

  useEffect(() => {
    base44.entities.Company.filter({}, { sort: "name", limit: 200 })
      .then((page) => setCompanies(page.items || []))
      .catch(() => setCompanies([]));
  }, []);

  useEffect(() => {
    loadDocs();
  }, [loadDocs]);

  // The workplaces of the selected company, for the workplace filter.
  useEffect(() => {
    if (filters.company === "all") {
      setWorkplaces([]);
      return;
    }
    listWorkplaces(filters.company).then(setWorkplaces).catch(() => setWorkplaces([]));
  }, [filters.company]);

  const setItem = (key, patch) =>
    setQueue((q) => q.map((item) => (item.key === key ? { ...item, ...patch } : item)));

  const runExtraction = async (documentId, key, docType) => {
    if (key) setItem(key, { status: "extracting" });
    const type = docType || (await base44.entities.TaxDocument.get(documentId).catch(() => null))?.doc_type;
    await extractDeclarationAll(documentId, type);
    if (key) setItem(key, { status: "ready" });
  };

  const handleFiles = async (files) => {
    setBusy(true);
    for (const file of files) {
      const key = `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      setQueue((q) => [{ key, name: file.name, status: "uploading" }, ...q]);

      if (file.size > MAX_FILE_MB * 1024 * 1024) {
        setItem(key, { status: "failed", message: dt(lang, "inbox.too_large") });
        continue;
      }

      try {
        const hash = await fileFingerprint(file);
        const existing = await findReupload(hash);
        if (existing) {
          setItem(key, { status: "duplicate" });
          continue;
        }

        const doc = await createDeclaration(file);
        setItem(key, { status: "classifying" });

        const classified = await classifyDeclaration(doc.id);
        if (classified.document?.status === "needs_type") {
          setItem(key, { status: "ready" });
          continue;
        }

        await runExtraction(doc.id, key, classified.document?.doc_type);
      } catch (e) {
        setItem(key, { status: "failed", message: e.message });
      }
    }
    setBusy(false);
    loadDocs();
  };

  const refreshRow = (updated) =>
    setDocs((list) => list.map((d) => (d.id === updated.id ? { ...d, ...updated } : d)));

  const handleChooseType = async (doc, code) => {
    setBusy(true);
    try {
      const updated = await base44.entities.TaxDocument.update(doc.id, {
        doc_type: code,
        status: "uploaded",
      });
      refreshRow(updated);
      await runExtraction(doc.id);
      toast({ title: dt(lang, "inbox.ready") });
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    } finally {
      setBusy(false);
      loadDocs();
    }
  };

  const handleExtract = async (doc) => {
    setBusy(true);
    try {
      await runExtraction(doc.id);
      toast({ title: dt(lang, "inbox.ready") });
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    } finally {
      setBusy(false);
      loadDocs();
    }
  };

  const handleCorrection = async (doc) => {
    setBusy(true);
    try {
      await base44.entities.TaxDocument.update(doc.id, {
        duplicate_action: "correction",
        is_correction: true,
        supersedes: doc.duplicate_of,
      });
      await runExtraction(doc.id);
      toast({ title: dt(lang, "inbox.correction") });
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    } finally {
      setBusy(false);
      loadDocs();
    }
  };

  const handleDuplicateReject = async (doc) => {
    setBusy(true);
    try {
      await base44.entities.TaxDocument.update(doc.id, {
        duplicate_action: "duplicate",
        status: "rejected",
      });
      toast({ title: dt(lang, "inbox.rejected") });
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    } finally {
      setBusy(false);
      loadDocs();
    }
  };

  const handleDelete = async (doc) => {
    setBusy(true);
    try {
      await deleteDeclaration(doc);
      toast({ title: dt(lang, "inbox.deleted") });
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    } finally {
      setBusy(false);
      loadDocs();
    }
  };

  const toggleSelect = (doc) =>
    setSelected((list) => (list.includes(doc.id) ? list.filter((id) => id !== doc.id) : [...list, doc.id]));

  const allSelected = docs.length > 0 && docs.every((doc) => selected.includes(doc.id));

  const toggleAll = () => setSelected(allSelected ? [] : docs.map((doc) => doc.id));

  const handleBulkDelete = async () => {
    setBusy(true);
    try {
      const targets = docs.filter((doc) => selected.includes(doc.id));
      for (const doc of targets) {
        await deleteDeclaration(doc);
      }
      setSelected([]);
      toast({ title: dt(lang, "inbox.deleted") });
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    } finally {
      setBusy(false);
      loadDocs();
    }
  };

  const companyMap = companies.reduce((acc, c) => {
    acc[c.id] = c;
    return acc;
  }, {});

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display font-bold text-foreground" style={{ fontSize: "clamp(1.5rem, 3vw, 2.25rem)" }}>
          {dt(lang, "inbox.title")}
        </h1>
        <p className="text-muted-foreground text-sm mt-1 max-w-3xl leading-relaxed">{dt(lang, "inbox.subtitle")}</p>
      </div>

      <Card className="p-5 space-y-4 border-border">
        <DeclarationDropzone onFiles={handleFiles} disabled={busy} />
        <UploadProgress items={queue} />
      </Card>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold text-foreground flex items-center gap-2">
            <Inbox className="h-4 w-4 text-muted-foreground" />
            {dt(lang, "inbox.list")}
            <span className="text-xs font-normal text-muted-foreground">({docs.length})</span>
          </h2>
        </div>

        <DeclarationFilters
          value={filters}
          companies={companies}
          workplaces={workplaces}
          onChange={(next) => {
            setFilters(next.company === filters.company ? next : { ...next, workplace: "all" });
            setSelected([]);
          }}
        />

        {selected.length > 0 && (
          <DeclarationBulkBar
            count={selected.length}
            busy={busy}
            onDelete={handleBulkDelete}
            onClear={() => setSelected([])}
          />
        )}

        <Card className="overflow-hidden border-border">
          {loading ? (
            <div className="p-10 text-center text-sm text-muted-foreground">…</div>
          ) : docs.length === 0 ? (
            <div className="p-10 text-center text-sm text-muted-foreground">{dt(lang, "inbox.empty")}</div>
          ) : (
            <>
              <div className="hidden lg:grid grid-cols-12 gap-3 px-4 py-2 border-b border-border bg-muted/50 text-[11px] font-medium text-muted-foreground">
                <div className="col-span-3 flex items-center gap-2">
                  <Checkbox
                    checked={allSelected}
                    onCheckedChange={toggleAll}
                    aria-label={dt(lang, "inbox.select_all")}
                  />
                  {dt(lang, "inbox.col_file")}
                </div>
                <div className="col-span-2">{dt(lang, "inbox.col_company")}</div>
                <div className="col-span-2">{dt(lang, "inbox.col_type")}</div>
                <div className="col-span-2">{dt(lang, "inbox.col_period")}</div>
                <div className="col-span-1">{dt(lang, "inbox.col_status")}</div>
                <div className="col-span-2 text-end">{dt(lang, "inbox.col_actions")}</div>
              </div>
              {docs.map((doc) => (
                <DeclarationRow
                  key={doc.id}
                  doc={doc}
                  company={companyMap[doc.company]}
                  busy={busy}
                  selected={selected.includes(doc.id)}
                  onSelect={toggleSelect}
                  onChooseType={(code) => handleChooseType(doc, code)}
                  onExtract={() => handleExtract(doc)}
                  onCorrection={() => handleCorrection(doc)}
                  onDuplicateReject={() => handleDuplicateReject(doc)}
                  onDelete={() => handleDelete(doc)}
                />
              ))}
            </>
          )}
        </Card>
      </div>
    </div>
  );
}