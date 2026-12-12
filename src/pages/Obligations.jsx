import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useLang } from "@/lib/LanguageContext";
import { useToast } from "@/components/ui/use-toast";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import ObligationsPanel from "@/components/obligations/ObligationsPanel";
import { ot } from "@/lib/obligationsUi";

export default function Obligations() {
  const { lang } = useLang();
  const { toast } = useToast();
  const [companies, setCompanies] = useState([]);
  const [companyId, setCompanyId] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const page = await base44.entities.Company.filter({}, { sort: "name", limit: 200 });
        const list = page.items || [];
        setCompanies(list);
        const wanted = new URLSearchParams(window.location.search).get("company");
        const preselected = list.some((c) => c.id === wanted) ? wanted : list[0]?.id || "";
        setCompanyId((prev) => prev || preselected);
      } catch (e) {
        toast({ title: e.message, variant: "destructive" });
      } finally {
        setLoading(false);
      }
    })();
  }, [toast]);

  const selectedCompany = companies.find((c) => c.id === companyId) || null;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-foreground" style={{ fontSize: "clamp(1.5rem, 3vw, 2.25rem)" }}>
            {ot(lang, "title")}
          </h1>
          <p className="text-muted-foreground text-sm mt-1">{ot(lang, "subtitle")}</p>
        </div>
      </div>

      <Card className="p-5 border-border">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <div className="space-y-1.5">
            <Label>{ot(lang, "company")}</Label>
            <Select value={companyId} onValueChange={setCompanyId} disabled={loading}>
              <SelectTrigger>
                <SelectValue placeholder="—" />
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
        </div>
      </Card>

      {selectedCompany ? (
        <ObligationsPanel company={selectedCompany} />
      ) : (
        !loading && <Card className="p-10 text-center border-border text-sm text-muted-foreground">{ot(lang, "empty")}</Card>
      )}
    </div>
  );
}