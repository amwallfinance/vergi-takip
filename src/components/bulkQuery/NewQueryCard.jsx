import React, { useMemo, useState } from "react";
import { useLang } from "@/lib/LanguageContext";
import { tq } from "@/lib/topluSorguI18n";
import { SORGU_TURLERI, EN_FAZLA_GUN, aralikGecerli, bugun, gunSayisi, sorguBaslat } from "@/lib/topluSorgu";
import { useToast } from "@/components/ui/use-toast";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Search, Send } from "lucide-react";

const ALL = "all";
const COMPANY_TYPES = ["kurumlar", "sahis_bilanco", "sahis_isletme"];

function ayBasi() {
  const b = bugun();
  return `${b.slice(0, 8)}01`;
}

export default function NewQueryCard({ companies, onStarted }) {
  const { lang } = useLang();
  const { toast } = useToast();

  const [tur, setTur] = useState("earsiv_gelen");
  const [baslangic, setBaslangic] = useState(ayBasi());
  const [bitis, setBitis] = useState(bugun());
  const [durum, setDurum] = useState("active");
  const [tip, setTip] = useState(ALL);
  const [ara, setAra] = useState("");
  const [secili, setSecili] = useState(() => new Set());
  const [gonderiliyor, setGonderiliyor] = useState(false);

  const gorunen = useMemo(() => {
    const q = ara.trim().toLocaleLowerCase("tr");
    return companies.filter((c) =>
      (durum === ALL || (c.status || "active") === durum) &&
      (tip === ALL || c.company_type === tip) &&
      (!q || (c.name || "").toLocaleLowerCase("tr").includes(q) || (c.vkn || "").includes(q))
    );
  }, [companies, durum, tip, ara]);

  const tumuSecili = gorunen.length > 0 && gorunen.every((c) => secili.has(c.id));
  const gun = gunSayisi(baslangic, bitis);
  const gecerli = aralikGecerli(baslangic, bitis);

  const degistir = (id, deger) =>
    setSecili((onceki) => {
      const yeni = new Set(onceki);
      if (deger) yeni.add(id);
      else yeni.delete(id);
      return yeni;
    });

  const tumunuDegistir = () =>
    setSecili((onceki) => {
      const yeni = new Set(onceki);
      for (const c of gorunen) tumuSecili ? yeni.delete(c.id) : yeni.add(c.id);
      return yeni;
    });

  const baslat = async () => {
    if (!gecerli) return toast({ title: tq(lang, "bq.err_range"), variant: "destructive" });
    if (!secili.size) return toast({ title: tq(lang, "bq.err_none"), variant: "destructive" });
    setGonderiliyor(true);
    try {
      const id = await sorguBaslat({ tur, sirketler: [...secili], baslangic, bitis });
      toast({ title: tq(lang, "bq.started") });
      onStarted?.(id);
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    } finally {
      setGonderiliyor(false);
    }
  };

  return (
    <Card className="p-4 border-border space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <Label>{tq(lang, "bq.type")}</Label>
          <Select value={tur} onValueChange={setTur}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {SORGU_TURLERI.map((v) => (
                <SelectItem key={v} value={v}>{tq(lang, `bq.type.${v}`)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="bq-from">{tq(lang, "bq.from")}</Label>
          <Input id="bq-from" type="date" value={baslangic} max={bitis || bugun()} onChange={(e) => setBaslangic(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="bq-to">{tq(lang, "bq.to")}</Label>
          <Input id="bq-to" type="date" value={bitis} min={baslangic} max={bugun()} onChange={(e) => setBitis(e.target.value)} />
        </div>
      </div>
      <p className={`text-xs ${gecerli ? "text-muted-foreground" : "text-traffic-red"}`}>
        {tq(lang, "bq.range_hint")} ({gun}/{EN_FAZLA_GUN})
      </p>

      <div className="space-y-2">
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1.5 min-w-[9rem]">
            <Label>{tq(lang, "bq.filter_status")}</Label>
            <Select value={durum} onValueChange={setDurum}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>{lang === "tr" ? "Tümü" : lang === "en" ? "All" : "الكل"}</SelectItem>
                <SelectItem value="active">{tq(lang, "bq.status.active")}</SelectItem>
                <SelectItem value="passive">{tq(lang, "bq.status.passive")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5 min-w-[12rem]">
            <Label>{tq(lang, "bq.filter_type")}</Label>
            <Select value={tip} onValueChange={setTip}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>{lang === "tr" ? "Tümü" : lang === "en" ? "All" : "الكل"}</SelectItem>
                {COMPANY_TYPES.map((v) => (
                  <SelectItem key={v} value={v}>{tq(lang, `bq.ctype.${v}`)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="relative flex-1 min-w-[12rem]">
            <Search className="absolute top-1/2 -translate-y-1/2 start-3 h-4 w-4 text-muted-foreground" />
            <Input className="ps-9" value={ara} onChange={(e) => setAra(e.target.value)} placeholder={tq(lang, "bq.search")} />
          </div>
        </div>

        <div className="rounded-md border border-border">
          <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-border bg-secondary/30">
            <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
              <Checkbox checked={tumuSecili} onCheckedChange={tumunuDegistir} disabled={!gorunen.length} />
              {tq(lang, "bq.select_all")} ({gorunen.length})
            </label>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="digits">{secili.size} {tq(lang, "bq.selected")}</Badge>
              {secili.size > 0 && (
                <Button variant="ghost" size="sm" onClick={() => setSecili(new Set())}>{tq(lang, "bq.clear")}</Button>
              )}
            </div>
          </div>
          <div className="max-h-72 overflow-y-auto divide-y divide-border">
            {gorunen.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">{tq(lang, "bq.no_companies")}</p>
            ) : (
              gorunen.map((c) => (
                <label key={c.id} className="flex items-center gap-3 px-3 py-2 text-sm cursor-pointer hover:bg-secondary/40">
                  <Checkbox checked={secili.has(c.id)} onCheckedChange={(v) => degistir(c.id, !!v)} />
                  <span className="flex-1 truncate">{c.name}</span>
                  <span className="text-xs text-muted-foreground digits">{c.vkn || tq(lang, "bq.no_vkn")}</span>
                </label>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {tq(lang, "bq.summary", { n: secili.size * gun, c: secili.size, d: gun })}
        </p>
        <Button onClick={baslat} disabled={gonderiliyor || !gecerli || !secili.size}>
          {gonderiliyor ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          {tq(lang, "bq.start")}
        </Button>
      </div>
    </Card>
  );
}
