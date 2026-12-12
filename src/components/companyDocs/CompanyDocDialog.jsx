import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import { useLang } from "@/lib/LanguageContext";
import { cd, categoryLabel, CATEGORIES } from "@/lib/companyDocsUi";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const EMPTY = { company: "", title: "", category: "ticaret_sicil", issue_date: "", expiry_date: "", notes: "" };

export default function CompanyDocDialog({ open, onClose, companies = [], doc, defaultCompany, onSaved }) {
  const { lang } = useLang();
  const { toast } = useToast();
  const [form, setForm] = useState(EMPTY);
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFile(null);
    setForm(
      doc
        ? {
            company: doc.company || "",
            title: doc.title || "",
            category: doc.category || "ticaret_sicil",
            issue_date: doc.issue_date || "",
            expiry_date: doc.expiry_date || "",
            notes: doc.notes || "",
          }
        : { ...EMPTY, company: defaultCompany || companies[0]?.id || "" }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, doc?.id, defaultCompany]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const save = async () => {
    if (!form.company || !form.title.trim() || (!doc && !file)) {
      toast({ title: cd(lang, "required"), variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const data = {
        company: form.company,
        title: form.title.trim(),
        category: form.category,
        issue_date: form.issue_date || undefined,
        expiry_date: form.expiry_date || undefined,
        notes: form.notes,
      };
      if (file) {
        const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
        data.file_uri = file_uri;
        data.file_name = file.name;
        data.file_size = file.size;
      }
      if (doc) {
        await base44.entities.CompanyDocument.update(doc.id, data);
      } else {
        await base44.entities.CompanyDocument.create(data);
      }
      toast({ title: cd(lang, doc ? "saved" : "uploaded") });
      onSaved();
      onClose();
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{cd(lang, doc ? "dialog_edit" : "dialog_add")}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>{cd(lang, "field_title")}</Label>
            <Input
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              placeholder={cd(lang, "field_title_hint")}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{cd(lang, "field_company")}</Label>
              <Select value={form.company} onValueChange={(v) => set("company", v)}>
                <SelectTrigger>
                  <SelectValue placeholder={cd(lang, "field_company")} />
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
              <Label>{cd(lang, "field_category")}</Label>
              <Select value={form.category} onValueChange={(v) => set("category", v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {categoryLabel(lang, c)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>{cd(lang, "field_file")}</Label>
            <Input type="file" accept=".pdf,image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} />
            <p className="text-[11px] text-muted-foreground">
              {file ? file.name : doc?.file_name ? `${doc.file_name} · ${cd(lang, "keep_file")}` : cd(lang, "file_hint")}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{cd(lang, "field_issue_date")}</Label>
              <Input type="date" value={form.issue_date} onChange={(e) => set("issue_date", e.target.value)} className="digits" />
            </div>
            <div className="space-y-1.5">
              <Label>{cd(lang, "field_expiry_date")}</Label>
              <Input type="date" value={form.expiry_date} onChange={(e) => set("expiry_date", e.target.value)} className="digits" />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>{cd(lang, "field_notes")}</Label>
            <Textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={2} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            {cd(lang, "cancel")}
          </Button>
          <Button onClick={save} disabled={saving}>
            {saving ? cd(lang, "saving") : cd(lang, "save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}