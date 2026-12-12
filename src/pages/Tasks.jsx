import React, { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useLang } from "@/lib/LanguageContext";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CheckSquare, Plus, TriangleAlert } from "lucide-react";
import TaskRow from "@/components/tasks/TaskRow";
import TaskFormDialog from "@/components/tasks/TaskFormDialog";

const STATUS_FILTERS = ["all", "open", "in_progress", "done"];

export default function Tasks() {
  const { t } = useLang();
  const { toast } = useToast();
  const today = new Date().toISOString().slice(0, 10);

  const [companies, setCompanies] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [counts, setCounts] = useState({ active: 0, overdue: 0, done: 0 });
  const [statusFilter, setStatusFilter] = useState("all");
  const [companyFilter, setCompanyFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const refresh = () => setReloadKey((key) => key + 1);

  useEffect(() => {
    (async () => {
      try {
        const page = await base44.entities.Company.filter({}, { sort: "name", limit: 200 });
        setCompanies(page.items || []);
      } catch (e) {
        toast({ title: e.message, variant: "destructive" });
      }
    })();
  }, [toast]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const query = {};
        if (statusFilter !== "all") query.status = statusFilter;
        if (companyFilter !== "all") query.company = companyFilter;
        const page = await base44.entities.Task.filter(query, { sort: "due_date", limit: 200 });
        setTasks(page.items || []);
      } catch (e) {
        toast({ title: e.message, variant: "destructive" });
      } finally {
        setLoading(false);
      }
    })();
  }, [statusFilter, companyFilter, reloadKey, toast]);

  useEffect(() => {
    (async () => {
      try {
        const [active, overdue, done] = await Promise.all([
          base44.entities.Task.count({ status: { $in: ["open", "in_progress"] } }),
          base44.entities.Task.count({ status: { $in: ["open", "in_progress"] }, due_date: { $lt: today } }),
          base44.entities.Task.count({ status: "done" }),
        ]);
        setCounts({ active, overdue, done });
      } catch {
        // counters are informational only
      }
    })();
  }, [reloadKey, today]);

  const companyMap = useMemo(
    () => Object.fromEntries(companies.map((c) => [c.id, c.name])),
    [companies]
  );

  const handleToggle = async (task) => {
    try {
      await base44.entities.Task.update(task.id, { status: task.status === "done" ? "open" : "done" });
      refresh();
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    }
  };

  const handleDelete = async (task) => {
    try {
      await base44.entities.Task.delete(task.id);
      toast({ title: t("tasks.deleted") });
      refresh();
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    }
  };

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (task) => {
    setEditing(task);
    setDialogOpen(true);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-foreground" style={{ fontSize: "clamp(1.5rem, 3vw, 2.25rem)" }}>
            {t("tasks.title")}
          </h1>
          <p className="text-muted-foreground text-sm mt-1">{t("tasks.subtitle")}</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          {t("tasks.add")}
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4 border-border">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">{t("tasks.active_count")}</span>
            <CheckSquare className="h-4 w-4 text-primary" />
          </div>
          <div className="mt-1.5 text-2xl font-display font-bold digits text-foreground">{counts.active}</div>
        </Card>
        <Card className="p-4 border-border">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">{t("tasks.overdue_count")}</span>
            <TriangleAlert className="h-4 w-4 text-traffic-red" />
          </div>
          <div className="mt-1.5 text-2xl font-display font-bold digits text-traffic-red">{counts.overdue}</div>
        </Card>
        <Card className="p-4 border-border">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">{t("tasks.done_count")}</span>
            <CheckSquare className="h-4 w-4 text-traffic-green" />
          </div>
          <div className="mt-1.5 text-2xl font-display font-bold digits text-traffic-green">{counts.done}</div>
        </Card>
      </div>

      <Card className="p-4 border-border">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>{t("common.status")}</Label>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_FILTERS.map((value) => (
                  <SelectItem key={value} value={value}>
                    {value === "all" ? t("common.all") : t(`tasks.status.${value}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>{t("tasks.company")}</Label>
            <Select value={companyFilter} onValueChange={setCompanyFilter}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("common.all")}</SelectItem>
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

      <Card className="border-border overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-secondary/30">
          <h2 className="font-display font-semibold text-sm text-foreground">{t("tasks.list")}</h2>
          <Badge variant="outline" className="digits">
            {tasks.length}
          </Badge>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-14">
            <div className="w-8 h-8 border-4 border-secondary border-t-primary rounded-full animate-spin" />
          </div>
        ) : tasks.length === 0 ? (
          <div className="text-center py-14 px-6">
            <p className="text-sm font-medium text-foreground">{t("tasks.empty")}</p>
            <p className="text-sm text-muted-foreground mt-1">{t("tasks.empty_hint")}</p>
            <Button className="mt-4" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              {t("tasks.add")}
            </Button>
          </div>
        ) : (
          tasks.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              companyName={companyMap[task.company]}
              onToggle={handleToggle}
              onEdit={openEdit}
              onDelete={handleDelete}
            />
          ))
        )}
      </Card>

      <TaskFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        task={editing}
        companies={companies}
        onSaved={refresh}
      />
    </div>
  );
}