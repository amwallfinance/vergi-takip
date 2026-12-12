import React from "react";
import { Building2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { dt } from "@/lib/declI18n";
import { useLang } from "@/lib/LanguageContext";

export default function CompanyLink({ company, companies, busy, onLink, onCreate }) {
  const { lang } = useLang();

  if (company) {
    return (
      <div className="flex items-center gap-2 text-sm text-foreground min-w-0">
        <Building2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
        <span className="truncate font-medium">{company.name}</span>
        <span className="text-[11px] text-muted-foreground digits shrink-0" dir="ltr">
          VKN {company.vkn || "—"}
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select value="" onValueChange={onLink} disabled={busy}>
        <SelectTrigger className="h-8 w-56 text-xs">
          <SelectValue placeholder={dt(lang, "review.link_company")} />
        </SelectTrigger>
        <SelectContent>
          {companies.map((c) => (
            <SelectItem key={c.id} value={c.id}>
              {c.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button size="sm" variant="outline" onClick={onCreate} disabled={busy}>
        <Plus className="h-3.5 w-3.5" />
        {dt(lang, "review.create_company")}
      </Button>
    </div>
  );
}