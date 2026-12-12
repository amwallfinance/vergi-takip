import React, { useEffect, useState } from "react";
import { FileText } from "lucide-react";
import { useLang } from "@/lib/LanguageContext";
import { Card } from "@/components/ui/card";
import DocumentBulkBar from "@/components/documents/DocumentBulkBar";
import DocumentRow from "@/components/documents/DocumentRow";

export default function DocumentList({
  documents,
  companyMap,
  loading,
  onApprove,
  onDelete,
  onTypeChange,
  busy,
}) {
  const { t } = useLang();
  const [selected, setSelected] = useState([]);

  useEffect(() => {
    setSelected([]);
  }, [documents]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-14">
        <div className="w-8 h-8 border-4 border-secondary border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!documents.length) {
    return (
      <Card className="p-10 text-center border-border">
        <FileText className="h-10 w-10 mx-auto text-muted-foreground/40" />
        <p className="mt-3 text-muted-foreground">{t("doc.no_documents")}</p>
      </Card>
    );
  }

  const allIds = documents.map((d) => d.id);
  // No selection -> the bulk actions target every listed document
  const targets = selected.length ? selected : allIds;
  const allSelected = selected.length === documents.length;

  const toggle = (id) => {
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  };

  const toggleAll = () => {
    setSelected(allSelected ? [] : allIds);
  };

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <DocumentBulkBar
        count={selected.length}
        total={documents.length}
        allSelected={allSelected}
        onToggleAll={toggleAll}
        onApprove={() => onApprove(targets)}
        onDelete={() => onDelete(targets)}
        busy={busy}
      />

      <div className="divide-y divide-border">
        {documents.map((d) => (
          <DocumentRow
            key={d.id}
            doc={d}
            company={companyMap[d.company]}
            selected={selected.includes(d.id)}
            onToggle={() => toggle(d.id)}
            onApprove={onApprove}
            onDelete={onDelete}
            onTypeChange={onTypeChange}
            busy={busy}
          />
        ))}
      </div>
    </div>
  );
}