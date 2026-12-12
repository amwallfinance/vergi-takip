import React from "react";
import { CheckCircle2, Loader2, AlertCircle, Copy } from "lucide-react";
import { dt } from "@/lib/declI18n";
import { useLang } from "@/lib/LanguageContext";

const ICON = {
  uploading: Loader2,
  classifying: Loader2,
  extracting: Loader2,
  ready: CheckCircle2,
  failed: AlertCircle,
  duplicate: Copy,
};

const LABEL = {
  uploading: "inbox.uploading",
  classifying: "inbox.classifying",
  extracting: "inbox.extracting",
  ready: "inbox.ready",
  failed: "inbox.failed",
  duplicate: "inbox.already_uploaded",
};

export default function UploadProgress({ items }) {
  const { lang } = useLang();
  if (!items.length) return null;
  return (
    <ul className="space-y-1.5">
      {items.map((item) => {
        const Icon = ICON[item.status] || Loader2;
        const spinning = ["uploading", "classifying", "extracting"].includes(item.status);
        const tone =
          item.status === "ready"
            ? "text-traffic-green"
            : item.status === "failed"
            ? "text-destructive"
            : item.status === "duplicate"
            ? "text-traffic-amber"
            : "text-primary";
        return (
          <li key={item.key} className="flex items-center gap-2 text-xs text-muted-foreground">
            <Icon className={`h-3.5 w-3.5 shrink-0 ${tone} ${spinning ? "animate-spin" : ""}`} />
            <span className="truncate max-w-[240px] text-foreground" dir="ltr">
              {item.name}
            </span>
            <span>— {dt(lang, LABEL[item.status] || "inbox.uploading")}</span>
            {item.message && <span className="text-destructive">· {item.message}</span>}
          </li>
        );
      })}
    </ul>
  );
}