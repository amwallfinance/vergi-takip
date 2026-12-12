import React, { useCallback, useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useLang } from "@/lib/LanguageContext";
import { useToast } from "@/components/ui/use-toast";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AlertCircle, Loader2 } from "lucide-react";
import TrialBalanceUpload from "@/components/trialBalance/TrialBalanceUpload";
import TrialBalanceList from "@/components/trialBalance/TrialBalanceList";
import TrialBalanceSummary from "@/components/trialBalance/TrialBalanceSummary";
import AccountsTable from "@/components/trialBalance/AccountsTable";
import OpinionCard from "@/components/trialBalance/OpinionCard";
import { tb } from "@/lib/trialBalanceUi";

export default function TrialBalance() {
  const { lang } = useLang();
  const { toast } = useToast();
  const [companies, setCompanies] = useState([]);
  const [companyId, setCompanyId] = useState("");
  const [records, setRecords] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [analyzingId, setAnalyzingId] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const page = await base44.entities.Company.filter({}, { sort: "name", limit: 200 });
        const list = page.items || [];
        setCompanies(list);
        setCompanyId(list[0]?.id || "");
      } catch (e) {
        toast({ title: e.message, variant: "destructive" });
      } finally {
        setLoading(false);
      }
    })();
  }, [toast]);

  const loadRecords = useCallback(async () => {
    if (!companyId) return;
    try {
      const page = await base44.entities.TrialBalance.filter(
        { company: companyId },
        { sort: "-created_date", limit: 50 }
      );
      const list = page.items || [];
      setRecords(list);
      setSelectedId(list[0]?.id || "");
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    }
  }, [companyId, toast]);

  useEffect(() => {
    setRecords([]);
    setSelectedId("");
    loadRecords();
  }, [loadRecords]);

  const company = companies.find((c) => c.id === companyId) || null;
  const selected = records.find((r) => r.id === selectedId) || null;

  const analyze = async (record) => {
    setAnalyzingId(record.id);
    setSelectedId(record.id);
    setRecords((prev) => prev.map((r) => (r.id === record.id ? { ...r, status: "analyzing" } : r)));
    try {
      const res = await base44.functions.invoke("analyzeTrialBalance", {
        trial_balance_id: record.id,
        lang,
      });
      if (res.data?.error) throw new Error(res.data.error);
      setRecords((prev) => prev.map((r) => (r.id === record.id ? { ...r, ...res.data.trial_balance } : r)));
    } catch (e) {
      setRecords((prev) =>
        prev.map((r) => (r.id === record.id ? { ...r, status: "failed", notes: e.message } : r))
      );
      toast({ title: e.message, variant: "destructive" });
    } finally {
      setAnalyzingId("");
    }
  };

  const handleCreated = (record) => {
    setRecords((prev) => [record, ...prev]);
    analyze(record);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display font-bold text-foreground" style={{ fontSize: "clamp(1.5rem, 3vw, 2.25rem)" }}>
          {tb(lang, "title")}
        </h1>
        <p className="text-muted-foreground text-sm mt-1">{tb(lang, "subtitle")}</p>
      </div>

      <Card className="p-5 border-border">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <div className="space-y-1.5">
            <Label>{tb(lang, "company")}</Label>
            <Select value={companyId} onValueChange={setCompanyId} disabled={loading}>
              <SelectTrigger>
                <SelectValue placeholder="—" />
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
        </div>
      </Card>

      {company ? (
        <>
          <TrialBalanceUpload
            company={company}
            onCreated={handleCreated}
            disabled={Boolean(analyzingId) || loading}
          />

          <TrialBalanceList records={records} selectedId={selectedId} onSelect={setSelectedId} />

          {selected ? (
            selected.status === "ready" ? (
              <div className="space-y-4">
                <TrialBalanceSummary
                  record={selected}
                  onReanalyze={() => analyze(selected)}
                  busy={analyzingId === selected.id}
                />
                <AccountsTable accounts={selected.accounts || []} />
                <OpinionCard record={selected} />
              </div>
            ) : selected.status === "failed" ? (
              <Card className="p-6 border-border space-y-3">
                <div className="flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-foreground">{tb(lang, "failed")}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{selected.notes}</p>
                  </div>
                </div>
                <Button size="sm" variant="outline" onClick={() => analyze(selected)} disabled={Boolean(analyzingId)}>
                  {tb(lang, "reanalyze")}
                </Button>
              </Card>
            ) : (
              <Card className="p-10 flex flex-col items-center gap-3 border-border">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground">{tb(lang, "analyzing")}</p>
              </Card>
            )
          ) : (
            !loading && (
              <Card className="p-10 text-center border-border text-sm text-muted-foreground">
                {tb(lang, "select_hint")}
              </Card>
            )
          )}
        </>
      ) : (
        !loading && <Card className="p-10 text-center border-border text-sm text-muted-foreground">{tb(lang, "empty")}</Card>
      )}
    </div>
  );
}