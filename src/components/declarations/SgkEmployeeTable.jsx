import React from "react";
import { Users } from "lucide-react";
import { formatNumber } from "@/lib/format";
import { hizmetRows, hizmetTotals } from "@/lib/sgk";

// Read-only view of the employee table read from a Sigortalı Hizmet Listesi.
// The totals are the ones code calculated, not figures read from the page.
export default function SgkEmployeeTable({ lines = [] }) {
  const rows = hizmetRows(lines);
  const totals = hizmetTotals(rows);

  if (!rows.length) return null;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Users className="h-4 w-4 text-muted-foreground" />
        <h3 className="text-sm font-semibold text-foreground">Sigortalı hizmet listesi</h3>
        <span className="text-[11px] text-muted-foreground">
          {totals.kisi} kişi · {formatNumber(totals.gun, 0)} gün · {formatNumber(totals.pek)} TL PEK
        </span>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-[11px]">
          <thead className="bg-muted/50 text-muted-foreground">
            <tr>
              <th className="px-2 py-1.5 text-start font-medium">S.No</th>
              <th className="px-2 py-1.5 text-start font-medium min-w-40">Ad Soyad</th>
              <th className="px-2 py-1.5 text-start font-medium">S.Güvenlik No</th>
              <th className="px-2 py-1.5 text-end font-medium">Ücret</th>
              <th className="px-2 py-1.5 text-end font-medium">İkramiye</th>
              <th className="px-2 py-1.5 text-end font-medium">Gün</th>
              <th className="px-2 py-1.5 text-center font-medium">Giriş</th>
              <th className="px-2 py-1.5 text-center font-medium">Çıkış</th>
              <th className="px-2 py-1.5 text-center font-medium">İÇN</th>
              <th className="px-2 py-1.5 text-center font-medium">EGN</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id || row.index} className="border-t border-border">
                <td className="px-2 py-1.5 text-muted-foreground digits">{row.index}</td>
                <td className="px-2 py-1.5 text-foreground">{row.name || "—"}</td>
                <td className="px-2 py-1.5 text-muted-foreground digits" dir="ltr">
                  {row.tckn ? `*******${row.tckn.slice(-4)}` : "—"}
                </td>
                <td className="px-2 py-1.5 text-end digits">{formatNumber(row.ucret)}</td>
                <td className="px-2 py-1.5 text-end digits">{row.ikramiye ? formatNumber(row.ikramiye) : "—"}</td>
                <td className="px-2 py-1.5 text-end digits">{formatNumber(row.days, 0)}</td>
                <td className="px-2 py-1.5 text-center text-muted-foreground digits">{row.hireDate || "—"}</td>
                <td className="px-2 py-1.5 text-center text-muted-foreground digits">{row.exitDate || "—"}</td>
                <td className="px-2 py-1.5 text-center text-muted-foreground digits">{row.exitCode || "—"}</td>
                <td className="px-2 py-1.5 text-center text-muted-foreground digits">{row.missingCode || "—"}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-muted/30 font-semibold">
            <tr className="border-t border-border">
              <td className="px-2 py-1.5" colSpan={3}>
                Toplam · {totals.kisi} kişi
              </td>
              <td className="px-2 py-1.5 text-end digits" colSpan={2}>
                {formatNumber(totals.pek)} TL
              </td>
              <td className="px-2 py-1.5 text-end digits">{formatNumber(totals.gun, 0)}</td>
              <td className="px-2 py-1.5" colSpan={4} />
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}