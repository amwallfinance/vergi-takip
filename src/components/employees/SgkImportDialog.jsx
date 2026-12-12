import React, { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useLang } from "@/lib/LanguageContext";
import { useToast } from "@/components/ui/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Upload, FileText } from "lucide-react";
import { et } from "@/lib/employeesUi";
import { formatCurrency } from "@/lib/format";

const ACCEPT = ".pdf,.xlsx,.csv,.png,.jpg,.jpeg";

const cleanTckn = (value) => String(value || "").replace(/\D/g, "");

export default function SgkImportDialog({ open, onOpenChange, companyId, employees, onImported }) {
  const { lang } = useLang();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const [rows, setRows] = useState([]);
  const [fileName, setFileName] = useState("");

  useEffect(() => {
    if (open) return;
    setRows([]);
    setFileName("");
    setBusy(false);
  }, [open]);

  const existingByTckn = useMemo(() => {
    const map = new Map();
    (employees || []).forEach((employee) => {
      const key = cleanTckn(employee.tckn);
      if (key) map.set(key, employee);
    });
    return map;
  }, [employees]);

  const plan = useMemo(() => {
    const creates = [];
    const updates = [];
    rows.forEach((row) => {
      const existing = row.tckn ? existingByTckn.get(row.tckn) : null;
      if (existing) {
        updates.push({
          id: existing.id,
          full_name: row.full_name,
          tckn: row.tckn || existing.tckn,
          gross_salary: row.gross_salary,
          ...(row.position ? { position: row.position } : {}),
          ...(row.hire_date ? { hire_date: row.hire_date } : {}),
          ...(row.incentive_5510 ? { incentive_5510: true } : {}),
        });
      } else {
        creates.push({
          company: companyId,
          full_name: row.full_name,
          tckn: row.tckn,
          position: row.position,
          hire_date: row.hire_date,
          gross_salary: row.gross_salary,
          incentive_5510: row.incentive_5510,
          status: "active",
        });
      }
    });
    return { creates, updates };
  }, [rows, existingByTckn, companyId]);

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !companyId) return;
    setFileName(file.name);
    setRows([]);
    setBusy(true);
    try {
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      const response = await base44.functions.invoke("importSgkList", {
        company_id: companyId,
        file_uri,
        file_name: file.name,
      });
      const list = response.data?.employees || [];
      setRows(list);
      if (!list.length) toast({ title: et(lang, "import_empty"), variant: "destructive" });
    } catch (error) {
      toast({
        title: error?.response?.data?.error || error.message,
        variant: "destructive",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleImport = async () => {
    if (!plan.creates.length && !plan.updates.length) return;
    setBusy(true);
    try {
      if (plan.creates.length) await base44.entities.Employee.bulkCreate(plan.creates);
      if (plan.updates.length) await base44.entities.Employee.bulkUpdate(plan.updates);
      toast({
        title: `${et(lang, "import_done")} · +${plan.creates.length} / ↻${plan.updates.length}`,
      });
      onOpenChange(false);
      onImported();
    } catch (error) {
      toast({ title: error.message, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{et(lang, "import_sgk")}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">{et(lang, "import_hint")}</p>

          <label
            className="flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border bg-secondary/20 px-6 py-8 cursor-pointer hover:bg-secondary/40 transition-colors"
            htmlFor="sgk-import-file"
          >
            <Upload className="h-6 w-6 text-muted-foreground" />
            <span className="text-sm font-medium text-foreground">{et(lang, "import_choose")}</span>
            <span className="text-[11px] text-muted-foreground">PDF · XLSX · CSV · JPG · PNG</span>
            <input
              id="sgk-import-file"
              type="file"
              accept={ACCEPT}
              className="hidden"
              disabled={busy || !companyId}
              onChange={handleFile}
            />
          </label>

          {fileName && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <FileText className="h-4 w-4" />
              <span className="truncate">{fileName}</span>
              {busy && <span className="text-xs">· {et(lang, "import_working")}</span>}
            </div>
          )}

          {rows.length > 0 && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="digits">
                  {rows.length}
                </Badge>
                <Badge className="bg-primary/10 text-primary border-primary/20" variant="outline">
                  {et(lang, "import_new")}: {plan.creates.length}
                </Badge>
                <Badge variant="outline">
                  {et(lang, "import_update")}: {plan.updates.length}
                </Badge>
              </div>

              <div className="overflow-x-auto rounded-md border border-border">
                <table className="w-full text-sm min-w-[560px]">
                  <thead>
                    <tr className="border-b border-border bg-secondary/30 text-muted-foreground">
                      <th className="text-start font-medium px-3 py-2">{et(lang, "name")}</th>
                      <th className="text-start font-medium px-3 py-2">{et(lang, "tckn")}</th>
                      <th className="text-start font-medium px-3 py-2">{et(lang, "position")}</th>
                      <th className="text-end font-medium px-3 py-2">{et(lang, "gross")}</th>
                      <th className="text-center font-medium px-3 py-2">{et(lang, "import_state")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, index) => {
                      const existing = row.tckn ? existingByTckn.get(row.tckn) : null;
                      return (
                        <tr key={`${row.tckn || row.full_name}-${index}`} className="border-b border-border last:border-0">
                          <td className="px-3 py-2 text-foreground">{row.full_name}</td>
                          <td className="px-3 py-2 digits text-muted-foreground">{row.tckn || "—"}</td>
                          <td className="px-3 py-2 text-muted-foreground">{row.position || "—"}</td>
                          <td className="px-3 py-2 digits text-end text-foreground">
                            {formatCurrency(row.gross_salary, 2)}
                          </td>
                          <td className="px-3 py-2 text-center">
                            <Badge variant={existing ? "secondary" : "outline"}>
                              {existing ? et(lang, "import_update") : et(lang, "import_new")}
                            </Badge>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {lang === "ar" ? "إلغاء" : lang === "tr" ? "İptal" : "Cancel"}
          </Button>
          <Button onClick={handleImport} disabled={busy || (!plan.creates.length && !plan.updates.length)}>
            {et(lang, "import_run")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}