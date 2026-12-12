import React, { useState } from "react";
import moment from "moment";
import { base44 } from "@/api/base44Client";
import { useLang } from "@/lib/LanguageContext";
import { useToast } from "@/components/ui/use-toast";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import UploadDropzone from "@/components/documents/UploadDropzone";
import { tb } from "@/lib/trialBalanceUi";

export default function TrialBalanceUpload({ company, onCreated, disabled }) {
  const { lang } = useLang();
  const { toast } = useToast();
  const [month, setMonth] = useState(moment().month() + 1);
  const [year, setYear] = useState(moment().year());
  const [busy, setBusy] = useState(false);

  const handleFiles = async (files) => {
    const file = files?.[0];
    if (!file || !company?.id) return;
    setBusy(true);
    try {
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      const created = await base44.entities.TrialBalance.create({
        company: company.id,
        period_month: Number(month),
        period_year: Number(year),
        file_uri,
        file_name: file.name,
        status: "uploaded",
      });
      onCreated?.(created);
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="p-5 space-y-4 border-border">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
        <div className="space-y-1.5">
          <Label>{tb(lang, "period")}</Label>
          <div className="flex items-center gap-2">
            <Input
              type="number"
              min={1}
              max={12}
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="digits"
              placeholder="MM"
            />
            <Input
              type="number"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="digits"
              placeholder="YYYY"
            />
          </div>
        </div>
        <p className="text-xs text-muted-foreground sm:col-span-2">{tb(lang, "upload_hint")}</p>
      </div>

      <UploadDropzone
        onFiles={handleFiles}
        disabled={busy || disabled}
        multiple={false}
        hint={tb(lang, "upload_hint")}
        accept=".pdf,.csv,.xlsx,.xls,.png,.jpg,.jpeg,application/pdf,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,image/png,image/jpeg"
      />
    </Card>
  );
}