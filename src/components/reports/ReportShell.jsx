import React, { useRef, useState } from "react";
import ReportHeader from "./ReportHeader";
import { downloadPdf } from "@/lib/reportExport";

// Shared chrome of a report page: header, export buttons, loading state and the
// printable region handed to the PDF exporter.
export default function ReportShell({ title, subtitle, filters, loading, onExcel, children, pdfName }) {
  const reportRef = useRef(null);
  const [busy, setBusy] = useState(false);

  const exportPdf = async () => {
    setBusy(true);
    try {
      await downloadPdf(reportRef.current, pdfName || "report");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <ReportHeader
        title={title}
        subtitle={subtitle}
        onExcel={onExcel}
        onPdf={exportPdf}
        busy={busy || loading}
      >
        {filters}
      </ReportHeader>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-secondary border-t-primary" />
        </div>
      ) : (
        <div ref={reportRef} className="space-y-5">
          {children}
        </div>
      )}
    </div>
  );
}