import React from "react";
import { Link } from "react-router-dom";
import { Landmark } from "lucide-react";
import { formatNumber } from "@/lib/format";
import { gibHeader, gibRows, gibTotals } from "@/lib/gib";
import { typeLabel } from "@/lib/taxTypes";

// Read-only view of the tax table read from a GİB tahakkuk fişi, with the
// amount due and its vade. The slip proves the debt, not the payment.
export default function GibLinesTable({ doc, fields = [], lines = [] }) {
  const rows = gibRows(lines);
  const header = gibHeader(fields);
  const totals = gibTotals(rows);
  const declared = header.toplam;
  const dueDate = rows.map((row) => row.vade).find(Boolean) || "";

  if (!rows.length) return null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Landmark className="h-4 w-4 text-muted-foreground" />
        <h3 className="text-sm font-semibold text-foreground">Tahakkuk fişi satırları</h3>
        {header.tahakkukNo && (
          <span className="text-[11px] text-muted-foreground digits" dir="ltr">
            {header.tahakkukNo}
          </span>
        )}
        {dueDate && (
          <span className="text-[11px] text-muted-foreground">
            Vade <span className="digits">{dueDate}</span>
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
        {header.anaKod && (
          <span dir="ltr">
            {header.anaKod} {header.anaAdi}
          </span>
        )}
        {header.vergiDairesi && <span>{header.vergiDairesi}</span>}
        {doc?.linked_document ? (
          <Link to={`/declarations/${doc.linked_document}`} className="text-primary hover:underline">
            Bağlı beyanname
          </Link>
        ) : (
          <span className="text-traffic-amber">
            {header.anaKod ? "Bağlı beyanname bulunamadı" : "Ana vergi kodu okunamadı"}
          </span>
        )}
      </div>

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-[11px]">
          <thead className="bg-muted/50 text-muted-foreground">
            <tr>
              <th className="px-2 py-1.5 text-start font-medium">Kod</th>
              <th className="px-2 py-1.5 text-start font-medium">Tür</th>
              <th className="px-2 py-1.5 text-end font-medium">Matrah</th>
              <th className="px-2 py-1.5 text-end font-medium">Oran</th>
              <th className="px-2 py-1.5 text-end font-medium">Tahakkuk eden</th>
              <th className="px-2 py-1.5 text-end font-medium">Mahsup edilen</th>
              <th className="px-2 py-1.5 text-end font-medium">Ödenecek</th>
              <th className="px-2 py-1.5 text-center font-medium">Vade</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.id || index} className="border-t border-border">
                <td className="px-2 py-1.5 text-muted-foreground digits" dir="ltr">
                  {row.kod || "—"}
                </td>
                <td className="px-2 py-1.5 text-foreground">{row.tur || "—"}</td>
                <td className="px-2 py-1.5 text-end digits">{formatNumber(row.matrah)}</td>
                <td className="px-2 py-1.5 text-end digits text-muted-foreground">
                  {row.oran ? `%${row.oran}` : "—"}
                </td>
                <td className="px-2 py-1.5 text-end digits">{formatNumber(row.tahakkukEden)}</td>
                <td className="px-2 py-1.5 text-end digits">{formatNumber(row.mahsupEdilen)}</td>
                <td className="px-2 py-1.5 text-end digits font-medium">{formatNumber(row.odenecek)}</td>
                <td className="px-2 py-1.5 text-center text-muted-foreground digits">{row.vade || "—"}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-muted/30 font-semibold">
            <tr className="border-t border-border">
              <td className="px-2 py-1.5" colSpan={6}>
                Satır toplamı
              </td>
              <td className="px-2 py-1.5 text-end digits">{formatNumber(totals.total)}</td>
              <td className="px-2 py-1.5" />
            </tr>
            {declared !== null && (
              <tr className="border-t border-border">
                <td className="px-2 py-1.5" colSpan={6}>
                  Fişte yazılı toplam ödenecek
                </td>
                <td className="px-2 py-1.5 text-end digits">{formatNumber(declared)}</td>
                <td className="px-2 py-1.5" />
              </tr>
            )}
          </tfoot>
        </table>
      </div>
    </div>
  );
}