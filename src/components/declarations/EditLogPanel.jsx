import React from "react";
import moment from "moment";
import { History } from "lucide-react";
import { dt } from "@/lib/declI18n";
import { useLang } from "@/lib/LanguageContext";

export default function EditLogPanel({ edits = [] }) {
  const { lang } = useLang();
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
        <History className="h-3.5 w-3.5 text-muted-foreground" />
        {dt(lang, "review.edit_log")}
      </h3>

      {edits.length === 0 ? (
        <p className="text-xs text-muted-foreground">{dt(lang, "review.no_edits")}</p>
      ) : (
        <ul className="space-y-1.5 max-h-64 overflow-y-auto pe-1">
          {edits.map((edit) => (
            <li key={edit.id} className="rounded-lg border border-border px-2.5 py-1.5 text-[11px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-muted-foreground" dir="ltr">
                  {edit.field_code}
                </span>
                <span className="text-muted-foreground">
                  {edit.edited_at ? moment(edit.edited_at).format("DD.MM.YYYY HH:mm") : ""}
                </span>
              </div>
              <div className="mt-0.5 text-foreground" dir="ltr">
                <span className="line-through text-muted-foreground">{edit.old_value || "—"}</span>
                {" → "}
                <span className="font-medium">{edit.new_value || "—"}</span>
              </div>
              <div className="text-muted-foreground truncate">{edit.user_email}</div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}