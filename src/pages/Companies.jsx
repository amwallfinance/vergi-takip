import React, { useEffect, useState, useCallback } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useLang } from "@/lib/LanguageContext";
import { useAuth } from "@/lib/AuthContext";
import { useToast } from "@/components/ui/use-toast";
import { Plus, Pencil, Trash2, Search, Building2, ChevronDown, ChevronUp, FolderOpen, Home as HomeIcon, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
} from "@/components/ui/alert-dialog";
import CompanyFormDialog from "@/components/companies/CompanyFormDialog";
import { formatCurrency } from "@/lib/format";
import { cd } from "@/lib/companyDocsUi";

const TYPE_KEY = {
  kurumlar: "company.type.kurumlar",
  sahis_bilanco: "company.type.sahis_bilanco",
  sahis_isletme: "company.type.sahis_isletme",
};

export default function Companies() {
  const { t, dir, lang } = useLang();
  const { user } = useAuth();
  const role = user?.role || "client";
  const canEdit = ["admin", "accountant", "client"].includes(role); // müşteri: yalnızca kendi şirketleri (RLS)
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [companies, setCompanies] = useState([]);
  const [rentMap, setRentMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [expanded, setExpanded] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [search, setSearch] = useState(searchParams.get("q") || "");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const page = await base44.entities.Company.filter({}, { sort: "-created_date", limit: 100 });
      const items = page.items || [];
      setCompanies(items);
      // load rent contracts for each company in one pass
      if (items.length) {
        const rents = await base44.entities.RentContract.filter(
          { company: { $in: items.map((c) => c.id) } },
          { limit: 500 }
        );
        const map = {};
        (rents.items || []).forEach((r) => {
          (map[r.company] = map[r.company] || []).push(r);
        });
        setRentMap(map);
      }
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = companies.filter((c) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (c.name || "").toLowerCase().includes(q) || (c.vkn || "").includes(q);
  });

  const onSearchChange = (v) => {
    setSearch(v);
    setSearchParams(v ? { q: v } : {}, { replace: true });
  };

  const openAdd = () => {
    setEditing(null);
    setDialogOpen(true);
  };
  const openEdit = (c) => {
    setEditing(c);
    setDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      // delete rent contracts first
      const rents = rentMap[deleteTarget.id] || [];
      if (rents.length) {
        await base44.entities.RentContract.deleteMany({ company: deleteTarget.id });
      }
      await base44.entities.Company.delete(deleteTarget.id);
      toast({ title: t("common.delete") + " ✓" });
      setDeleteTarget(null);
      load();
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-foreground" style={{ fontSize: "clamp(1.5rem, 3vw, 2.25rem)" }}>
            {t("company.title")}
          </h1>
          <p className="text-muted-foreground text-sm mt-1">{t("company.subtitle")}</p>
        </div>
        {canEdit && (
          <Button onClick={openAdd}>
            <Plus className="h-4 w-4" />
            {t("company.add")}
          </Button>
        )}
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={t("common.search")}
          className="ps-9 h-9"
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-4 border-secondary border-t-primary rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <Card className="p-10 text-center border-border">
          <Building2 className="h-10 w-10 mx-auto text-muted-foreground/40" />
          <p className="mt-3 text-muted-foreground">{t("company.no_companies")}</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((c) => {
            const rents = rentMap[c.id] || [];
            const isOpen = expanded === c.id;
            return (
              <Card key={c.id} className="border-border overflow-hidden">
                <div className="p-4 flex items-center gap-3">
                  <button
                    onClick={() => setExpanded(isOpen ? null : c.id)}
                    className="p-1 rounded hover:bg-secondary"
                  >
                    {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-foreground truncate">{c.name}</h3>
                      <Badge variant={c.status === "active" ? "default" : "secondary"}>
                        {c.status === "active" ? t("common.active") : t("common.passive")}
                      </Badge>
                      {rents.length > 0 && (
                        <Badge variant="outline" className="gap-1">
                          <HomeIcon className="h-3 w-3" />
                          {rents.length}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5 digits">
                      VKN {c.vkn} · {t(TYPE_KEY[c.company_type] || c.company_type)} · {c.tax_office || "—"}
                    </p>
                  </div>
                  {canEdit && (
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(c)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(c)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  )}
                </div>

                {isOpen && (
                  <div className="border-t border-border bg-secondary/30 px-4 py-3 space-y-3">
                    <div className="flex justify-end gap-2">
                      <Button asChild variant="outline" size="sm">
                        <Link to={`/companies/${c.id}`}>
                          <LayoutDashboard className="h-3.5 w-3.5" />
                          {t("panel.panel")}
                        </Link>
                      </Button>
                      <Button asChild variant="outline" size="sm">
                        <Link to={`/company-documents?company=${c.id}`}>
                          <FolderOpen className="h-3.5 w-3.5" />
                          {cd(lang, "open_archive")}
                        </Link>
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                      <Info label={t("company.muhtasar_period")} value={t(`common.${c.muhtasar_period}`)} />
                      <Info label={t("company.sgk_workplace_no")} value={c.sgk_workplace_no || "—"} />
                      <Info label={t("company.activity_code")} value={c.activity_code || "—"} />
                      <Info label={t("company.capital_amount")} value={formatCurrency(c.capital_amount || 0)} />
                    </div>
                    {c.partners?.length > 0 && (
                      <div>
                        <div className="text-xs text-muted-foreground mb-1">{t("company.partners")}</div>
                        <div className="flex flex-wrap gap-2">
                          {c.partners.map((p, i) => (
                            <Badge key={i} variant="outline" className="digits">
                              {p.name} · {p.share}%
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                    {rents.length > 0 && (
                      <div>
                        <div className="text-xs text-muted-foreground mb-1">{t("company.rent_contracts")}</div>
                        <div className="space-y-1">
                          {rents.map((r) => (
                            <div key={r.id} className="text-sm flex items-center gap-2 flex-wrap digits">
                              <span className="font-medium">{r.landlord_name}</span>
                              <Badge variant="outline">{t(`rent.landlord_type.${r.landlord_type}`)}</Badge>
                              <span className="text-muted-foreground">{formatCurrency(r.monthly_rent_amount)}</span>
                              {r.subject_to_stopaj && <Badge variant="outline">Stopaj</Badge>}
                              {r.subject_to_kdv && <Badge variant="outline">KDV</Badge>}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {c.notes && <p className="text-sm text-muted-foreground">{c.notes}</p>}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {canEdit && dialogOpen && (
        <CompanyFormDialog
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          company={editing}
          onSaved={load}
        />
      )}

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("common.delete")}</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.name}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              {t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Info({ label, value }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="font-medium digits">{value}</div>
    </div>
  );
}