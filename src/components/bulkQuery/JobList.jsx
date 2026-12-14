import React, { useEffect, useState } from "react";
import { useLang } from "@/lib/LanguageContext";
import { tq } from "@/lib/topluSorguI18n";
import { isDetayi, sorguIptal } from "@/lib/topluSorgu";
import { useToast } from "@/components/ui/use-toast";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChevronDown, ChevronUp, Loader2, Square } from "lucide-react";

const DURUM_RENK = {
  bekliyor: "bg-secondary text-foreground",
  calisiyor: "bg-primary/15 text-primary",
  tamamlandi: "bg-traffic-green/15 text-traffic-green",
  iptal: "bg-muted text-muted-foreground",
};

function tarihSaat(iso, lang) {
  try {
    return new Date(iso).toLocaleString(lang === "ar" ? "ar-u-nu-latn" : lang, { dateStyle: "short", timeStyle: "short" });
  } catch {
    return iso;
  }
}

function Bar({ job }) {
  const pct = job.toplam ? Math.round(((job.biten + job.hatali + job.atlanan) / job.toplam) * 100) : 0;
  return (
    <div className="h-2 w-full rounded-full bg-primary/15 overflow-hidden" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
    </div>
  );
}

function JobDetail({ job, companyMap }) {
  const { lang } = useLang();
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);

  // Refresh the breakdown whenever the job's counters move
  useEffect(() => {
    let iptal = false;
    isDetayi(job.id).then((r) => !iptal && setRows(r), (e) => !iptal && setError(e.message));
    return () => { iptal = true; };
  }, [job.id, job.biten, job.hatali, job.atlanan]);

  if (error) return <p className="text-sm text-traffic-red px-4 py-3">{error}</p>;
  if (!rows) return <div className="flex justify-center py-4"><Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /></div>;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-xs text-muted-foreground bg-secondary/30">
          <tr>
            <th className="text-start font-medium px-4 py-2">{tq(lang, "bq.detail.company")}</th>
            <th className="text-start font-medium px-3 py-2">{tq(lang, "bq.detail.result")}</th>
            <th className="text-end font-medium px-3 py-2">{tq(lang, "bq.job.invoices")}</th>
            <th className="text-start font-medium px-4 py-2">{tq(lang, "bq.detail.error")}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((r) => (
            <tr key={r.company}>
              <td className="px-4 py-2">{companyMap[r.company] || r.company}</td>
              <td className="px-3 py-2">
                <div className="flex flex-wrap gap-1">
                  {Object.entries(r.durumlar).map(([d, n]) => (
                    <Badge key={d} variant="outline" className="digits font-normal">
                      {tq(lang, `bq.gorev.${d}`)} {n}/{r.gunler}
                    </Badge>
                  ))}
                </div>
              </td>
              <td className="px-3 py-2 text-end digits">{r.fatura}</td>
              <td className="px-4 py-2 text-xs text-traffic-red">{r.hata || ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function JobList({ jobs, companyMap, openId, onToggle }) {
  const { lang } = useLang();
  const { toast } = useToast();
  const [stopping, setStopping] = useState(null);

  const stop = async (job) => {
    setStopping(job.id);
    try {
      await sorguIptal(job.id);
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    } finally {
      setStopping(null);
    }
  };

  if (!jobs.length) {
    return <Card className="p-10 text-center text-sm text-muted-foreground border-border">{tq(lang, "bq.jobs_empty")}</Card>;
  }

  return (
    <div className="space-y-3">
      {jobs.map((job) => {
        const acik = openId === job.id;
        const calisiyor = job.durum === "bekliyor" || job.durum === "calisiyor";
        return (
          <Card key={job.id} className="border-border overflow-hidden">
            <div className="p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-foreground">{tq(lang, `bq.type.${job.tur}`)}</span>
                  <span className={`text-xs rounded-full px-2 py-0.5 ${DURUM_RENK[job.durum] || ""}`}>
                    {calisiyor && <Loader2 className="inline h-3 w-3 me-1 animate-spin" />}
                    {tq(lang, `bq.job.durum.${job.durum}`)}
                  </span>
                  <span className="text-xs text-muted-foreground digits">
                    {job.baslangic} → {job.bitis} · {job.sirket_sayisi} {tq(lang, "bq.job.companies")}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {calisiyor && (
                    <Button variant="outline" size="sm" onClick={() => stop(job)} disabled={stopping === job.id}>
                      {stopping === job.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Square className="h-3.5 w-3.5" />}
                      {tq(lang, "bq.job.cancel")}
                    </Button>
                  )}
                  <Button variant="ghost" size="sm" onClick={() => onToggle(acik ? null : job.id)}>
                    {tq(lang, "bq.job.details")}
                    {acik ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
              <Bar job={job} />
              <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground digits">
                <span>{tq(lang, "bq.job.done")}: <b className="text-traffic-green">{job.biten}</b>/{job.toplam}</span>
                <span>{tq(lang, "bq.job.failed")}: <b className={job.hatali ? "text-traffic-red" : ""}>{job.hatali}</b></span>
                <span>{tq(lang, "bq.job.skipped")}: {job.atlanan}</span>
                <span><b className="text-foreground">{job.fatura_sayisi}</b> {tq(lang, "bq.job.invoices")}</span>
                <span className="ms-auto">
                  {tarihSaat(job.created_date, lang)}
                  {job.created_by ? ` · ${tq(lang, "bq.job.by")} ${job.created_by}` : ""}
                </span>
              </div>
              {job.durum === "bekliyor" && <p className="text-xs text-muted-foreground">{tq(lang, "bq.job.waiting_hint")}</p>}
            </div>
            {acik && (
              <div className="border-t border-border">
                <JobDetail job={job} companyMap={companyMap} />
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}
