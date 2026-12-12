import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import moment from "moment";
import { ArrowRight, Loader2, ScanText, ShieldCheck } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useLang } from "@/lib/LanguageContext";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import StatusChip from "@/components/declarations/StatusChip";
import FileViewer from "@/components/declarations/FileViewer";
import DeclarationForm from "@/components/declarations/DeclarationForm";
import FindingsPanel from "@/components/declarations/FindingsPanel";
import EditLogPanel from "@/components/declarations/EditLogPanel";
import ApproveBar from "@/components/declarations/ApproveBar";
import CompanyLink from "@/components/declarations/CompanyLink";
import SgkWorkplaceLink from "@/components/declarations/SgkWorkplaceLink";
import { linkSgkDocument } from "@/lib/workplace";
import TypePicker from "@/components/declarations/TypePicker";
import SgkEmployeeTable from "@/components/declarations/SgkEmployeeTable";
import GibLinesTable from "@/components/declarations/GibLinesTable";
import MizanLinesTable from "@/components/declarations/MizanLinesTable";
import { periodLabel, typeLabel } from "@/lib/taxTypes";
import { dt } from "@/lib/declI18n";
import { fieldStatuses, hasBlockingErrors } from "@/lib/taxRules";
import {
  approveDeclaration,
  crossFindings,
  draftFindings,
  extractDeclaration,
  extractDeclarationAll,
  fetchActiveRuleCodes,
  fetchDocumentLines,
  fetchSettings,
  fetchSgkRates,
  loadExtracted,
  logEdit,
  reopenDeclaration,
  saveFields,
} from "@/lib/declarations";

export default function DeclarationReview() {
  const { id } = useParams();
  const { user } = useAuth();
  const { lang } = useLang();
  const { toast } = useToast();

  const [doc, setDoc] = useState(null);
  const [fields, setFields] = useState([]);
  const [lines, setLines] = useState([]);
  const [sgkRates, setSgkRates] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [settings, setSettings] = useState({});
  const [activeCodes, setActiveCodes] = useState(null);
  const [crossFound, setCrossFound] = useState([]);
  const [edits, setEdits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [reextracting, setReextracting] = useState(false);
  const [saveState, setSaveState] = useState("");
  const dirtyRef = useRef(false);

  const load = useCallback(async () => {
    const [record, companyPage, settingsMap, codes, docLines, rates] = await Promise.all([
      base44.entities.TaxDocument.get(id),
      base44.entities.Company.filter({}, { sort: "name", limit: 200 }).catch(() => ({ items: [] })),
      fetchSettings(),
      fetchActiveRuleCodes(),
      fetchDocumentLines(id),
      fetchSgkRates(),
    ]);
    setDoc(record);
    setCompanies(companyPage.items || []);
    setSettings(settingsMap);
    setActiveCodes(codes);
    setLines(docLines);
    setSgkRates(rates);

    const extracted = await loadExtracted(record.extracted_id);
    setFields(extracted?.fields || []);
    dirtyRef.current = false;

    const editPage = await base44.entities.EditLog.filter(
      { document: id },
      { sort: "-created_at", limit: 25 }
    ).catch(() => ({ items: [] }));
    setEdits(editPage.items || []);
    setLoading(false);
  }, [id]);

  useEffect(() => {
    load().catch((e) => {
      setLoading(false);
      toast({ title: e.message, variant: "destructive" });
    });
  }, [load, toast]);

  const company = companies.find((c) => c.id === doc?.company) || null;
  const isSgk = doc?.doc_type === "SGK_HIZMET" || doc?.doc_type === "SGK_TAHAKKUK";

  const draftFound = useMemo(() => {
    if (!doc) return [];
    return draftFindings({
      doc,
      fields,
      lines,
      company,
      settings,
      sgkRates,
      activeCodes,
    });
  }, [doc, fields, lines, company, settings, sgkRates, activeCodes]);

  const allFindings = useMemo(() => [...draftFound, ...crossFound], [draftFound, crossFound]);
  const statuses = useMemo(() => fieldStatuses(draftFound), [draftFound]);
  const blocked = hasBlockingErrors(allFindings);
  const locked = ["approved", "approved_with_note", "superseded"].includes(doc?.status);

  // Cross checks need other declarations; run them once the record is loaded.
  useEffect(() => {
    if (!doc || locked) return undefined;
    let alive = true;
    const timer = setTimeout(() => {
      crossFindings({ doc, fields, lines, settings, sgkRates, activeCodes })
        .then((res) => alive && setCrossFound(res.findings))
        .catch(() => alive && setCrossFound([]));
    }, 800);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [doc?.id, doc?.status, fields, lines, settings, sgkRates, activeCodes, locked]);

  // Debounced save of the field list (rules re-run instantly from local state).
  useEffect(() => {
    if (!dirtyRef.current || !doc?.extracted_id || locked) return undefined;
    const timer = setTimeout(async () => {
      setSaveState("saving");
      try {
        await saveFields(doc.extracted_id, fields);
        setSaveState("saved");
      } catch (e) {
        setSaveState("");
        toast({ title: e.message, variant: "destructive" });
      }
    }, 700);
    return () => clearTimeout(timer);
  }, [fields, doc?.extracted_id, locked, toast]);

  const handleChange = (code, value) => {
    dirtyRef.current = true;
    setFields((list) => list.map((f) => (f.code === code ? { ...f, value } : f)));
  };

  const handleCommit = async (field, oldValue, newValue) => {
    setFields((list) => list.map((f) => (f.code === field.code ? { ...f, manual: true } : f)));
    try {
      await logEdit({ doc, field, oldValue, newValue, user });
      const page = await base44.entities.EditLog.filter({ document: id }, { sort: "-created_at", limit: 25 });
      setEdits(page.items || []);
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    }
  };

  const flushSave = async () => {
    if (!dirtyRef.current || !doc?.extracted_id) return;
    await saveFields(doc.extracted_id, fields);
    dirtyRef.current = false;
  };

  const handleApprove = async (note) => {
    setBusy(true);
    try {
      await flushSave();
      const cross = await crossFindings({ doc, fields, lines, settings, sgkRates, activeCodes });
      const updated = await approveDeclaration({
        doc,
        findings: [...draftFound, ...cross.findings],
        note,
        user,
        fields,
      });
      setDoc(updated);
      setCrossFound(cross.findings);
      toast({ title: dt(lang, "review.approved") });
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const handleReopen = async () => {
    setBusy(true);
    try {
      const updated = await reopenDeclaration(doc);
      setDoc(updated);
      setCrossFound([]);
      toast({ title: dt(lang, "review.reopened") });
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const handleType = async (code) => {
    setBusy(true);
    try {
      const updated = await base44.entities.TaxDocument.update(doc.id, { doc_type: code, status: "uploaded" });
      setDoc(updated);
      await handleExtract();
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const handleExtract = async (section) => {
    if (section) setReextracting(true);
    else setBusy(true);
    try {
      if (section) await extractDeclaration(doc.id, section);
      else await extractDeclarationAll(doc.id, doc.doc_type);
      const fresh = await base44.entities.TaxDocument.get(doc.id);
      setDoc(fresh);
      const extracted = await loadExtracted(fresh.extracted_id);
      setFields(extracted?.fields || []);
      setLines(await fetchDocumentLines(doc.id));
      dirtyRef.current = false;
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    } finally {
      setBusy(false);
      setReextracting(false);
    }
  };

  // An SGK document is linked through its workplace registry number, so the link
  // also stores the workplace for the company.
  const handleLink = async (companyId) => {
    try {
      if (isSgk) {
        const res = await linkSgkDocument(doc.id, companyId);
        setDoc(res.document);
        return;
      }
      const updated = await base44.entities.TaxDocument.update(doc.id, { company: companyId });
      setDoc(updated);
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    }
  };

  const handleCreateCompany = async () => {
    setBusy(true);
    try {
      const created = await base44.entities.Company.create({
        name: doc.company_name || doc.file_name || "Yeni şirket",
        vkn: doc.company_vkn || "",
        company_type: "kurumlar",
      });
      setCompanies((list) => [...list, created]);
      await handleLink(created.id);
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!doc) {
    return (
      <div className="text-center py-20 space-y-3">
        <p className="text-sm text-muted-foreground">404</p>
        <Button asChild variant="outline">
          <Link to="/upload">{dt(lang, "review.back")}</Link>
        </Button>
      </div>
    );
  }

  const needsType = doc.status === "needs_type" || doc.doc_type === "UNKNOWN";
  const noFields = fields.length === 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <Link to="/upload" className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
            <ArrowRight className="h-3 w-3 rtl:rotate-180" />
            {dt(lang, "review.back")}
          </Link>
          <h1 className="font-display font-bold text-foreground text-xl mt-1 flex items-center gap-2 flex-wrap">
            {typeLabel(doc.doc_type, lang)}
            <span className="text-sm font-normal text-muted-foreground">
              · {periodLabel(doc, lang)} · v{doc.version || 1}
            </span>
          </h1>
        </div>
        <div className="flex items-center gap-2">
          {saveState && (
            <span className="text-[11px] text-muted-foreground">
              {dt(lang, saveState === "saving" ? "review.saving" : "review.saved")}
            </span>
          )}
          <StatusChip status={doc.status} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 lg:sticky lg:top-4">
          <FileViewer fileUri={doc.file_uri} fileName={doc.file_name} mime={doc.file_mime} />
        </div>

        <div className="lg:col-span-7 space-y-4">
          <Card className="p-4 space-y-3 border-border">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CompanyLink
                company={company}
                companies={companies}
                busy={busy}
                onLink={handleLink}
                onCreate={handleCreateCompany}
              />
              <div className="flex items-center gap-3 text-[11px] text-muted-foreground digits">
                <span>
                  {dt(lang, "review.confidence")}: {Math.round((Number(doc.confidence) || 0) * 100)}%
                </span>
                {doc.approved_by && (
                  <span>
                    {dt(lang, "review.approved_by")}: {doc.approved_by}
                    {doc.approved_at ? ` · ${moment(doc.approved_at).format("DD.MM.YYYY HH:mm")}` : ""}
                  </span>
                )}
              </div>
            </div>

            {doc.approval_note && (
              <p className="text-[11px] text-traffic-amber" dir="ltr">
                {doc.approval_note}
              </p>
            )}
            {doc.error && <p className="text-[11px] text-destructive">{doc.error}</p>}

            {needsType ? (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground">{dt(lang, "review.type_needed")}</p>
                <TypePicker value="" onChange={handleType} disabled={busy} className="h-9 w-72" />
              </div>
            ) : noFields ? (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground">{dt(lang, "review.no_extraction")}</p>
                <Button size="sm" onClick={() => handleExtract()} disabled={busy}>
                  <ScanText className="h-3.5 w-3.5" />
                  {dt(lang, "review.extract_now")}
                </Button>
              </div>
            ) : ["draft", "uploaded", "processing", "approved", "approved_with_note"].includes(doc.status) ? (
              <ApproveBar
                status={doc.status}
                hasErrors={blocked}
                busy={busy}
                onApprove={() => handleApprove("")}
                onApproveWithNote={handleApprove}
                onReopen={handleReopen}
              />
            ) : null}
          </Card>

          {isSgk && (doc.status === "needs_company" || !company) && (
            <Card className="p-4 border-border">
              <SgkWorkplaceLink doc={doc} companies={companies} busy={busy} onLink={handleLink} />
            </Card>
          )}

          {!noFields && (
            <Card className="p-4 space-y-3 border-border">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-muted-foreground" />
                <h3 className="text-sm font-semibold text-foreground">{dt(lang, "review.form")}</h3>
              </div>
              <DeclarationForm
                fields={fields}
                statuses={statuses}
                locked={locked}
                onChange={handleChange}
                onCommit={handleCommit}
                onReextract={(group) => handleExtract(group)}
                reextracting={reextracting}
              />
            </Card>
          )}

          {doc.doc_type === "SGK_HIZMET" && lines.length > 0 && (
            <Card className="p-4 space-y-3 border-border">
              <SgkEmployeeTable lines={lines} />
            </Card>
          )}

          {doc.doc_type === "GIB_TAHAKKUK" && lines.length > 0 && (
            <Card className="p-4 space-y-3 border-border">
              <GibLinesTable doc={doc} fields={fields} lines={lines} />
            </Card>
          )}

          {doc.doc_type === "MIZAN" && lines.length > 0 && (
            <Card className="p-4 space-y-3 border-border">
              <MizanLinesTable lines={lines} />
            </Card>
          )}

          <Card className="p-4 border-border">
            <FindingsPanel findings={allFindings} />
          </Card>

          <Card className="p-4 border-border">
            <EditLogPanel edits={edits} />
          </Card>
        </div>
      </div>
    </div>
  );
}