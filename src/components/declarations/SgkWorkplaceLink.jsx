import React from "react";
import { Building2, IdCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { dt } from "@/lib/declI18n";
import { useLang } from "@/lib/LanguageContext";

// An SGK document has no VKN: the review screen shows the workplace registry
// number and the company proposed from the printed workplace title.
export default function SgkWorkplaceLink({ doc, companies, busy, onLink }) {
  const { lang } = useLang();
  const digits = doc.sicil_no_digits || "";
  const printed = doc.isyeri_sicil_no || digits;
  const proposed = companies.find((c) => c.id === doc.proposed_company) || null;

  if (!printed) return null;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <IdCard className="h-4 w-4 text-muted-foreground" />
        <h3 className="text-sm font-semibold text-foreground">{dt(lang, "review.sgk_workplace")}</h3>
      </div>

      <div className="rounded-md border border-border bg-muted/40 px-3 py-2 space-y-1">
        <p className="text-[11px] text-muted-foreground">{dt(lang, "review.sgk_sicil")}</p>
        <p className="text-sm font-medium digits break-all" dir="ltr">
          {printed}
        </p>
        {digits && digits !== printed && (
          <p className="text-[11px] text-muted-foreground digits break-all" dir="ltr">
            {digits}
          </p>
        )}
        {doc.company_name && <p className="text-xs text-muted-foreground">{doc.company_name}</p>}
      </div>

      {proposed ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">{dt(lang, "review.sgk_proposed")}:</span>
          <span className="text-sm font-medium text-foreground inline-flex items-center gap-1">
            <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
            {proposed.name}
          </span>
          <Button size="sm" onClick={() => onLink(proposed.id)} disabled={busy}>
            {dt(lang, "review.sgk_confirm")}
          </Button>
        </div>
      ) : (
        <p className="text-[11px] text-muted-foreground">{dt(lang, "review.sgk_hint")}</p>
      )}
    </div>
  );
}