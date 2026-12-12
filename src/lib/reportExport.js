// Excel (CSV, UTF-8 BOM) and PDF export shared by every report.
import { exportElementToPdf } from "./pdfExport";

const cell = (value) => {
  const text = value == null ? "" : String(value);
  return /[";\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export function downloadCsv(filename, header = [], rows = []) {
  const lines = [header, ...rows].map((line) => line.map(cell).join(";"));
  const blob = new Blob(["\uFEFF" + lines.join("\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export async function downloadPdf(element, filename) {
  if (!element) return;
  await exportElementToPdf(element, filename.endsWith(".pdf") ? filename : `${filename}.pdf`);
}