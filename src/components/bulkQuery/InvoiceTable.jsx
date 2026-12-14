import React, { useEffect, useMemo, useState } from "react";
import { useLang } from "@/lib/LanguageContext";
import { tq } from "@/lib/topluSorguI18n";
import { SORGU_TURLERI, faturalariGetir } from "@/lib/topluSorgu";
import { formatNumber } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2 } from "lucide-react";

const ALL = "all";

export default function InvoiceTable({ companies, companyMap, reloadKey }) {
  const { lang } = useLang();
  const [company, setCompany] = useState(ALL);
  const [tur, setTur] = useState(ALL);
  const [baslangic, setBaslangic] = useState("");
  const [bitis, setBitis] = useState("");
  const [data, setData] = useState({ items: [], fazla: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let iptal = false;
    setLoading(true);
    setError(null);
    faturalariGetir({ company, tur, baslangic, bitis })
      .then((r) => !iptal && setData(r), (e) => !iptal && setError(e.message))
      .finally(() => !iptal && setLoading(false));
    return () => { iptal = true; };
  }, [company, tur, baslangic, bitis, reloadKey]);

  const toplam = useMemo(
    () => data.items.reduce((s, f) => ({ matrah: s.matrah + Number(f.matrah || 0), kdv: s.kdv + Number(f.kdv || 0), toplam: s.toplam + Number(f.toplam || 0) }), { matrah: 0, kdv: 0, toplam: 0 }),
    [data.items]
  );
  const tumu = lang === "tr" ? "Tümü" : lang === "en" ? "All" : "الكل";

  return (
    <div className="space-y-4">
      <Card className="p-4 border-border">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="space-y-1.5">
            <Label>{tq(lang, "bq.detail.company")}</Label>
            <Select value={company} onValueChange={setCompany}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>{tumu}</SelectItem>
                {companies.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>{tq(lang, "bq.type")}</Label>
            <Select value={tur} onValueChange={setTur}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>{tumu}</SelectItem>
                {SORGU_TURLERI.map((v) => <SelectItem key={v} value={v}>{tq(lang, `bq.type.${v}`)}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="inv-from">{tq(lang, "bq.from")}</Label>
            <Input id="inv-from" type="date" value={baslangic} onChange={(e) => setBaslangic(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="inv-to">{tq(lang, "bq.to")}</Label>
            <Input id="inv-to" type="date" value={bitis} onChange={(e) => setBitis(e.target.value)} />
          </div>
        </div>
      </Card>

      <Card className="border-border overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-border bg-secondary/30 text-sm">
          <Badge variant="outline" className="digits">{data.items.length} {tq(lang, "bq.inv.count")}</Badge>
          <div className="flex flex-wrap gap-x-4 text-xs text-muted-foreground digits">
            <span>{tq(lang, "bq.inv.base")}: <b className="text-foreground">{formatNumber(toplam.matrah)}</b></span>
            <span>{tq(lang, "bq.inv.vat")}: <b className="text-foreground">{formatNumber(toplam.kdv)}</b></span>
            <span>{tq(lang, "bq.inv.total")}: <b className="text-foreground">{formatNumber(toplam.toplam)}</b></span>
          </div>
        </div>
        {loading ? (
          <div className="flex justify-center py-14"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
        ) : error ? (
          <p className="text-sm text-traffic-red p-4">{error}</p>
        ) : !data.items.length ? (
          <p className="text-sm text-muted-foreground text-center py-14">{tq(lang, "bq.inv.empty")}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="text-start font-medium px-4 py-2">{tq(lang, "bq.inv.date")}</th>
                  <th className="text-start font-medium px-3 py-2">{tq(lang, "bq.detail.company")}</th>
                  <th className="text-start font-medium px-3 py-2">{tq(lang, "bq.type")}</th>
                  <th className="text-start font-medium px-3 py-2">{tq(lang, "bq.inv.no")}</th>
                  <th className="text-start font-medium px-3 py-2">{tq(lang, "bq.inv.party")}</th>
                  <th className="text-end font-medium px-3 py-2">{tq(lang, "bq.inv.base")}</th>
                  <th className="text-end font-medium px-3 py-2">{tq(lang, "bq.inv.vat")}</th>
                  <th className="text-end font-medium px-4 py-2">{tq(lang, "bq.inv.total")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.items.map((f) => (
                  <tr key={f.id} className="hover:bg-secondary/30">
                    <td className="px-4 py-2 digits whitespace-nowrap">{f.tarih}</td>
                    <td className="px-3 py-2">{companyMap[f.company] || "—"}</td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      {tq(lang, `bq.type.${f.belge_turu}_${f.yon}`)}
                      {f.kaynak === "deneme" && <Badge variant="outline" className="ms-1.5 text-[10px] font-normal">{tq(lang, "bq.inv.demo")}</Badge>}
                    </td>
                    <td className="px-3 py-2 digits">{f.belge_no}</td>
                    <td className="px-3 py-2">
                      <div className="truncate max-w-[16rem]">{f.karsi_unvan || "—"}</div>
                      <div className="text-xs text-muted-foreground digits">{f.karsi_vkn}</div>
                    </td>
                    <td className="px-3 py-2 text-end digits">{formatNumber(f.matrah)}</td>
                    <td className="px-3 py-2 text-end digits">{formatNumber(f.kdv)}</td>
                    <td className="px-4 py-2 text-end digits font-medium">{formatNumber(f.toplam)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.fazla && <p className="text-xs text-muted-foreground px-4 py-2 border-t border-border">{tq(lang, "bq.inv.more")}</p>}
          </div>
        )}
      </Card>
    </div>
  );
}
