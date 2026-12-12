import React, { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useLang } from "@/lib/LanguageContext";
import { useAuth } from "@/lib/AuthContext";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Plus, Search, Users, Wallet, ReceiptText, Landmark, Upload } from "lucide-react";
import SgkImportDialog from "@/components/employees/SgkImportDialog";
import MetricCard from "@/components/forecast/MetricCard";
import EmployeeRow, { EMPLOYEE_COLUMNS } from "@/components/employees/EmployeeRow";
import EmployeeFormDialog from "@/components/employees/EmployeeFormDialog";
import { computePayroll, payrollTotals } from "@/lib/payroll";
import { et } from "@/lib/employeesUi";
import { formatCurrency } from "@/lib/format";

export default function Employees() {
  const { lang } = useLang();
  const { user } = useAuth();
  const { toast } = useToast();
  const canDelete = user?.role === "admin";

  const [companies, setCompanies] = useState([]);
  const [companyId, setCompanyId] = useState("");
  const [employees, setEmployees] = useState([]);
  const [settings, setSettings] = useState(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const refresh = () => setReloadKey((key) => key + 1);

  useEffect(() => {
    (async () => {
      try {
        const [page, settingsList] = await Promise.all([
          base44.entities.Company.filter({}, { sort: "name", limit: 200 }),
          base44.entities.Settings.list(),
        ]);
        const list = page.items || [];
        setCompanies(list);
        const arr = Array.isArray(settingsList) ? settingsList : settingsList?.items || [];
        setSettings(arr[0] || null);
        const wanted = new URLSearchParams(window.location.search).get("company");
        setCompanyId(list.some((c) => c.id === wanted) ? wanted : list[0]?.id || "");
      } catch (e) {
        toast({ title: e.message, variant: "destructive" });
      }
    })();
  }, [toast]);

  useEffect(() => {
    if (!companyId) {
      setEmployees([]);
      setLoading(false);
      return;
    }
    (async () => {
      setLoading(true);
      try {
        const page = await base44.entities.Employee.filter(
          { company: companyId },
          { sort: "full_name", limit: 200 }
        );
        setEmployees(page.items || []);
      } catch (e) {
        toast({ title: e.message, variant: "destructive" });
      } finally {
        setLoading(false);
      }
    })();
  }, [companyId, reloadKey, toast]);

  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return employees
      .filter(
        (e) =>
          !needle ||
          e.full_name?.toLowerCase().includes(needle) ||
          e.position?.toLowerCase().includes(needle)
      )
      .map((employee) => ({ employee, calc: computePayroll(employee, settings) }));
  }, [employees, search, settings]);

  const activeEmployees = useMemo(
    () => employees.filter((e) => e.status !== "passive"),
    [employees]
  );
  const totals = useMemo(() => payrollTotals(activeEmployees, settings), [activeEmployees, settings]);

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (employee) => {
    setEditing(employee);
    setDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await base44.entities.Employee.delete(deleting.id);
      toast({ title: et(lang, "deleted") });
      setDeleting(null);
      refresh();
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-foreground" style={{ fontSize: "clamp(1.5rem, 3vw, 2.25rem)" }}>
            {et(lang, "title")}
          </h1>
          <p className="text-muted-foreground text-sm mt-1">{et(lang, "subtitle")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => setImportOpen(true)} disabled={!companyId}>
            <Upload className="h-4 w-4" />
            {et(lang, "import_sgk")}
          </Button>
          <Button onClick={openCreate} disabled={!companyId}>
            <Plus className="h-4 w-4" />
            {et(lang, "add")}
          </Button>
        </div>
      </div>

      <Card className="p-4 border-border">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>{et(lang, "company")}</Label>
            <Select value={companyId} onValueChange={setCompanyId} disabled={!companies.length}>
              <SelectTrigger>
                <SelectValue placeholder={et(lang, "no_company")} />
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
            <Label>{et(lang, "search")}</Label>
            <div className="relative">
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={et(lang, "search")}
                className="ps-9"
              />
            </div>
          </div>
        </div>
      </Card>

      {!companyId ? (
        <Card className="p-10 text-center border-border">
          <p className="text-sm text-muted-foreground">{et(lang, "no_company")}</p>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <MetricCard
              label={et(lang, "headcount")}
              value={String(totals.headcount)}
              hint={et(lang, "payroll_note")}
              tone="primary"
              icon={Users}
            />
            <MetricCard
              label={et(lang, "total_gross")}
              value={formatCurrency(totals.gross, 0)}
              hint={et(lang, "total_sgk")}
              tone="default"
              icon={ReceiptText}
            />
            <MetricCard
              label={et(lang, "total_net")}
              value={formatCurrency(totals.net, 0)}
              hint={et(lang, "total_sgk")}
              tone="green"
              icon={Landmark}
            />
            <MetricCard
              label={et(lang, "total_cost")}
              value={formatCurrency(totals.employerCost, 0)}
              hint={formatCurrency(totals.sgkEmployer + totals.sgkEmployee, 0)}
              tone="amber"
              icon={Wallet}
            />
          </div>

          <Card className="border-border overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-secondary/30">
              <h2 className="font-display font-semibold text-sm text-foreground">{et(lang, "list")}</h2>
              <Badge variant="outline" className="digits">
                {rows.length}
              </Badge>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-14">
                <div className="w-8 h-8 border-4 border-secondary border-t-primary rounded-full animate-spin" />
              </div>
            ) : rows.length === 0 ? (
              <div className="text-center py-14 px-6">
                <p className="text-sm font-medium text-foreground">{et(lang, "empty")}</p>
                <p className="text-sm text-muted-foreground mt-1">{et(lang, "empty_hint")}</p>
                <Button className="mt-4" onClick={openCreate}>
                  <Plus className="h-4 w-4" />
                  {et(lang, "add")}
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm min-w-[1000px]">
                  <thead>
                    <tr className="border-b border-border bg-secondary/10">
                      {EMPLOYEE_COLUMNS(lang, canDelete)}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map(({ employee, calc }) => (
                      <EmployeeRow
                        key={employee.id}
                        employee={employee}
                        calc={calc}
                        lang={lang}
                        canDelete={canDelete}
                        alertDays={settings?.work_permit_alert_days}
                        onEdit={openEdit}
                        onDelete={setDeleting}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}

      <SgkImportDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        companyId={companyId}
        employees={employees}
        onImported={refresh}
      />

      <EmployeeFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        employee={editing}
        companyId={companyId}
        onSaved={refresh}
      />

      <AlertDialog open={Boolean(deleting)} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{et(lang, "delete_confirm")}</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting?.full_name} — {et(lang, "delete_hint")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{lang === "ar" ? "إلغاء" : lang === "tr" ? "İptal" : "Cancel"}</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              {lang === "ar" ? "حذف" : lang === "tr" ? "Sil" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}