import React from "react";
import { useLang } from "@/lib/LanguageContext";
import { Badge } from "@/components/ui/badge";
import { STATUS_VARIANT } from "@/lib/documents";

export default function DocumentStatusBadge({ status }) {
  const { t } = useLang();
  return <Badge variant={STATUS_VARIANT[status] || "outline"}>{t(`doc.status.${status}`)}</Badge>;
}