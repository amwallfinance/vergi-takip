import React, { useState } from "react";
import UploadDropzone from "@/components/documents/UploadDropzone";
import UploadProgress from "@/components/declarations/UploadProgress";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLang } from "@/lib/LanguageContext";
import { useToast } from "@/components/ui/use-toast";
import { mt } from "@/lib/mizanUi";
import { monthName } from "@/lib/taxTypes";
import { MAX_FILE_MB, extractDeclarationAll, findReupload } from "@/lib/declarations";
import { fileFingerprint } from "@/lib/documents";
import { createMizanDocument } from "@/lib/mizanContext";

const ACCEPT =
  ".xlsx,.xls,.csv,.pdf,application/pdf,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

// Upload a mizan: the company, period and type are chosen here, so the file is
// never classified. Excel / CSV is read cell by cell, a PDF by the model.
export default function MizanUploadForm({ companies = [], onDone }) {
  const { lang } = useLang();
  const { toast } = useToast();
  const now = new Date();
  const [company, setCompany] = useState(companies[0]?.id || "");
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [basis, setBasis] = useState("cumulative");
  const [queue, setQueue] = useState([]);
  const [busy, setBusy] = useState(false);

  const setItem = (key, patch) =>
    setQueue((list) => list.map((item) => (item.key === key ? { ...item, ...patch } : item)));

  const years = [0, 1, 2, 3].map((offset) => now.getFullYear() - offset);

  const handleFiles = async (files) => {
    if (!company) {
      toast({ title: mt(lang, "upload.needCompany"), variant: "destructive" });
      return;
    }
    setBusy(true);
    for (const file of files) {
      const key = `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      setQueue((list) => [{ key, name: file.name, status: "uploading" }, ...list]);

      if (file.size > MAX_FILE_MB * 1024 * 1024) {
        setItem(key, { status: "failed", message: mt(lang, "upload.tooLarge") });
        continue;
      }

      try {
        const hash = await fileFingerprint(file);
        if (await findReupload(hash)) {
          setItem(key, { status: "duplicate" });
          continue;
        }
        const doc = await createMizanDocument({ file, company, year, month, basis });
        setItem(key, { status: "extracting" });
        await extractDeclarationAll(doc.id, "MIZAN");
        setItem(key, { status: "ready" });
      } catch (error) {
        setItem(key, { status: "failed", message: error.message });
      }
    }
    setBusy(false);
    toast({ title: mt(lang, "upload.done") });
    if (onDone) onDone();
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">{mt(lang, "upload.company")}</label>
          <Select value={company} onValueChange={setCompany}>
            <SelectTrigger className="h-9">
              <SelectValue placeholder="—" />
            </SelectTrigger>
            <SelectContent>
              {companies.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">{mt(lang, "upload.year")}</label>
          <Select value={String(year)} onValueChange={(value) => setYear(Number(value))}>
            <SelectTrigger className="h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {years.map((item) => (
                <SelectItem key={item} value={String(item)}>
                  {item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">{mt(lang, "upload.month")}</label>
          <Select value={String(month)} onValueChange={(value) => setMonth(Number(value))}>
            <SelectTrigger className="h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Array.from({ length: 12 }, (_, index) => index + 1).map((item) => (
                <SelectItem key={item} value={String(item)}>
                  {monthName(item, lang)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">{mt(lang, "upload.basis")}</label>
          <div className="flex gap-1.5">
            <Button
              size="sm"
              variant={basis === "cumulative" ? "default" : "outline"}
              onClick={() => setBasis("cumulative")}
              className="flex-1"
            >
              {mt(lang, "upload.cumulative")}
            </Button>
            <Button
              size="sm"
              variant={basis === "monthly" ? "default" : "outline"}
              onClick={() => setBasis("monthly")}
              className="flex-1"
            >
              {mt(lang, "upload.monthly")}
            </Button>
          </div>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">{mt(lang, "upload.hint")}</p>
      <UploadDropzone onFiles={handleFiles} disabled={busy} accept={ACCEPT} hint={mt(lang, "upload.hint")} />
      <UploadProgress items={queue} />
    </div>
  );
}