import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useLang } from "@/lib/LanguageContext";
import { useAuth } from "@/lib/AuthContext";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Plus, Search, FolderOpen } from "lucide-react";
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
import CompanyDocCard from "@/components/companyDocs/CompanyDocCard";
import CompanyDocDialog from "@/components/companyDocs/CompanyDocDialog";
import { cd } from "@/lib/companyDocsUi";

export default function CompanyDocuments() {
  const { lang } = useLang();
  const { user } = useAuth();
  const { toast } = useToast();
  const role = user?.role || "client";
  const canEdit = ["admin", "accountant", "client"].includes(role); // müşteri: yalnızca kendi şirketleri (RLS)
  const canDelete = role === "admin";

  const [searchParams, setSearchParams] = useSearchParams();
  const companyFilter = searchParams.get("company") || "all";

  const [companies, setCompanies] = useState([]);
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [downloading, setDownloading] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    base44.entities.Company.filter({}, { limit: 100 })
      .then((page) => setCompanies(page.items || []))
      .catch((e) => toast({ title: e.message, variant: "destructive" }));
  }, [toast]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const query = companyFilter === "all" ? {} : { company: companyFilter };
      const page = await base44.entities.CompanyDocument.filter(query, {
        sort: "-created_date",
        limit: 300,
      });
      setDocs(page.items || []);
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [companyFilter, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const companyName = useMemo(() => {
    const map = {};
    companies.forEach((c) => {
      map[c.id] = c.name;
    });
    return map;
  }, [companies]);

  const filtered = docs.filter((d) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      (d.title || "").toLowerCase().includes(q) ||
      (d.file_name || "").toLowerCase().includes(q) ||
      (companyName[d.company] || "").toLowerCase().includes(q)
    );
  });

  const setCompanyFilter = (value) => {
    const next = {};
    if (value !== "all") next.company = value;
    setSearchParams(next, { replace: true });
  };

  const download = async (doc) => {
    if (!doc.file_uri) return;
    setDownloading(doc.id);
    try {
      const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({
        file_uri: doc.file_uri,
        expires_in: 600,
      });
      window.open(signed_url, "_blank", "noopener");
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    } finally {
      setDownloading(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await base44.entities.CompanyDocument.delete(deleteTarget.id);
      toast({ title: cd(lang, "deleted") });
      setDeleteTarget(null);
      load();
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    }
  };

  const openAdd = () => {
    setEditing(null);
    setDialogOpen(true);
  };
  const openEdit = (doc) => {
    setEditing(doc);
    setDialogOpen(true);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-foreground" style={{ fontSize: "clamp(1.5rem, 3vw, 2.25rem)" }}>
            {cd(lang, "title")}
          </h1>
          <p className="text-muted-foreground text-sm mt-1">{cd(lang, "subtitle")}</p>
        </div>
        {canEdit && (
          <Button onClick={openAdd}>
            <Plus className="h-4 w-4" />
            {cd(lang, "add")}
          </Button>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
        <div className="w-full sm:w-64">
          <Select value={companyFilter} onValueChange={setCompanyFilter}>
            <SelectTrigger>
              <SelectValue placeholder={cd(lang, "all_companies")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{cd(lang, "all_companies")}</SelectItem>
              {companies.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="relative w-full sm:max-w-sm">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={cd(lang, "search")}
            className="ps-9 h-9"
          />
        </div>
        <span className="text-xs text-muted-foreground digits sm:ms-auto">
          {cd(lang, "docs_count").replace("{count}", String(filtered.length))}
        </span>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-4 border-secondary border-t-primary rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <Card className="p-10 text-center border-border">
          <FolderOpen className="h-10 w-10 mx-auto text-muted-foreground/40" />
          <p className="mt-3 text-muted-foreground">{cd(lang, docs.length === 0 ? "empty" : "no_result")}</p>
          {docs.length === 0 && (
            <p className="text-xs text-muted-foreground mt-1">{cd(lang, "empty_hint")}</p>
          )}
          {canEdit && docs.length === 0 && (
            <Button className="mt-4" onClick={openAdd}>
              <Plus className="h-4 w-4" />
              {cd(lang, "add")}
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((doc) => (
            <CompanyDocCard
              key={doc.id}
              doc={doc}
              companyName={companyName[doc.company]}
              lang={lang}
              downloading={downloading === doc.id}
              canEdit={canEdit}
              canDelete={canDelete}
              onDownload={download}
              onEdit={openEdit}
              onDelete={setDeleteTarget}
            />
          ))}
        </div>
      )}

      {canEdit && dialogOpen && (
        <CompanyDocDialog
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          companies={companies}
          doc={editing}
          defaultCompany={companyFilter === "all" ? undefined : companyFilter}
          onSaved={load}
        />
      )}

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{cd(lang, "delete")}</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.title} · {cd(lang, "delete_confirm")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{cd(lang, "cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {cd(lang, "delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}