import React, { useEffect, useState } from "react";
import { CheckCheck } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useLang } from "@/lib/LanguageContext";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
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

export default function ApprovePendingButton({ currentId, onApproved }) {
  const { t } = useLang();
  const { toast } = useToast();
  const [ids, setIds] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    base44.entities.Document.filter({ status: "review" }, { limit: 500 })
      .then((page) => setIds((page.items || []).filter((d) => d.id !== currentId).map((d) => d.id)))
      .catch(() => {});
  }, [currentId]);

  if (!ids.length) return null;

  const approve = async () => {
    setBusy(true);
    try {
      await base44.entities.Document.bulkUpdate(ids.map((id) => ({ id, status: "confirmed" })));
      toast({ title: `${t("doc.bulk_approved_msg")} (${ids.length})` });
      setIds([]);
      onApproved?.();
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline" disabled={busy}>
          <CheckCheck className="h-4 w-4" />
          {t("doc.approve_pending")} ({ids.length})
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("doc.approve_pending")}</AlertDialogTitle>
          <AlertDialogDescription>{t("doc.approve_pending_confirm")}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
          <AlertDialogAction onClick={approve}>{t("doc.confirm")}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}