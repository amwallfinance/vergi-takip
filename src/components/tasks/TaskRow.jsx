import React from "react";
import { format, isValid } from "date-fns";
import { Building2, CalendarClock, CheckCircle2, Circle, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useLang } from "@/lib/LanguageContext";
import { cn } from "@/lib/utils";

const PRIORITY_VARIANT = {
  high: "destructive",
  medium: "secondary",
  low: "outline",
};

function formatDue(value) {
  const date = new Date(`${value}T00:00:00`);
  return isValid(date) ? format(date, "dd.MM.yyyy") : value;
}

export default function TaskRow({ task, companyName, onToggle, onEdit, onDelete }) {
  const { t } = useLang();
  const done = task.status === "done";
  const overdue = !done && task.due_date && task.due_date < new Date().toISOString().slice(0, 10);

  return (
    <div className="flex items-start gap-3 px-4 py-3 border-b border-border last:border-0 hover:bg-secondary/30 transition-colors">
      <button
        type="button"
        onClick={() => onToggle(task)}
        className="mt-0.5 shrink-0 text-muted-foreground hover:text-primary transition-colors"
        aria-label={t("tasks.toggle")}
      >
        {done ? <CheckCircle2 className="h-5 w-5 text-traffic-green" /> : <Circle className="h-5 w-5" />}
      </button>

      <div className="min-w-0 flex-1">
        <div className={cn("text-sm font-medium text-foreground", done && "line-through text-muted-foreground")}>
          {task.title}
        </div>
        <div className="flex flex-wrap items-center gap-2 mt-1.5">
          {companyName && (
            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
              <Building2 className="h-3 w-3" />
              {companyName}
            </span>
          )}
          {task.due_date && (
            <span
              className={cn(
                "inline-flex items-center gap-1 text-[11px] digits",
                overdue ? "text-traffic-red font-medium" : "text-muted-foreground"
              )}
            >
              <CalendarClock className="h-3 w-3" />
              {formatDue(task.due_date)}
            </span>
          )}
          <Badge variant={PRIORITY_VARIANT[task.priority] || "outline"} className="text-[10px]">
            {t(`tasks.priority.${task.priority || "medium"}`)}
          </Badge>
          {!done && task.status === "in_progress" && (
            <Badge variant="outline" className="text-[10px] border-primary/40 text-primary">
              {t("tasks.status.in_progress")}
            </Badge>
          )}
          {overdue && (
            <Badge variant="destructive" className="text-[10px]">
              {t("tasks.overdue")}
            </Badge>
          )}
        </div>
        {task.description && (
          <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{task.description}</p>
        )}
      </div>

      <div className="flex items-center gap-0.5 shrink-0">
        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => onEdit(task)}>
          <Pencil className="h-3.5 w-3.5" />
        </Button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-destructive">
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("tasks.delete_confirm")}</AlertDialogTitle>
              <AlertDialogDescription>{t("tasks.delete_hint")}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
              <AlertDialogAction onClick={() => onDelete(task)}>{t("common.delete")}</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}