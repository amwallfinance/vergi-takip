// Deterministic readers for the GİB accrual slip (MALİYE BAKANLIĞI TAHAKKUK FİŞİ).
// Nothing here calls AI: every figure comes from a box or a table row a human
// can see on the review screen. The slip proves the amount due and its vade;
// it is not a payment receipt.
import { parseAmount } from "./format";

export const GIB_COLUMNS = [
  { code: "kod", label: "Vergi Kodu" },
  { code: "tur", label: "Tür" },
  { code: "matrah", label: "Matrah" },
  { code: "oran", label: "Oran (%)" },
  { code: "tahakkuk_eden", label: "Tahakkuk Eden" },
  { code: "mahsup_edilen", label: "Mahsup Edilen" },
  { code: "odenecek", label: "Ödenecek" },
  { code: "vade", label: "Vade" },
];

// Tax code of the main tax printed on the slip -> declaration type.
export const GIB_CODE_DEFAULTS = {
  "0015": "KDV1",
  "0003": "MUHSGK",
  "0033": "KURUM_GECICI",
};

export const GIB_TUR_BY_KOD = {
  "0015": "KDV",
  "0003": "STPJ",
  "0033": "KGV",
  "1046": "TDMG",
  "1047": "DVER",
  "1048": "DAMGA",
};

const GIB_TUR_SET = ["KDV", "STPJ", "KGV", "TDMG", "DVER", "DAMGA", "5035"];

const digits = (value) => String(value ?? "").replace(/\D/g, "");

export const turOf = (kod, tur) => {
  const printed = String(tur ?? "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
  if (GIB_TUR_SET.includes(printed)) return printed;
  return GIB_TUR_BY_KOD[digits(kod).padStart(4, "0")] || printed || "";
};

// Stamp duty of the declaration itself (1048 / 5035 law).
export const isDamgaRow = (row) =>
  row?.tur === "DAMGA" || row?.tur === "5035" || digits(row?.kod).padStart(4, "0") === "1048";

const lineValues = (line) => {
  const map = new Map();
  (line?.values || []).forEach((item) => {
    if (item?.code) map.set(String(item.code).toLowerCase(), item.value);
  });
  return map;
};

const lineAmount = (map, code) => {
  const raw = map.get(code);
  if (raw === "" || raw === null || raw === undefined) return 0;
  const n = parseAmount(raw);
  return Number.isFinite(n) ? n : 0;
};

export function gibRows(lines = []) {
  return (lines || [])
    .filter((line) => line?.line_type !== "employee")
    .map((line) => {
      const map = lineValues(line);
      const kod = digits(map.get("kod")).padStart(4, "0");
      return {
        id: line.id,
        index: line.index || 0,
        kod,
        tur: turOf(kod, map.get("tur")),
        matrah: lineAmount(map, "matrah"),
        oran: lineAmount(map, "oran"),
        tahakkukEden: lineAmount(map, "tahakkuk_eden"),
        mahsupEdilen: lineAmount(map, "mahsup_edilen"),
        odenecek: lineAmount(map, "odenecek"),
        vade: String(map.get("vade") || ""),
      };
    })
    .filter((row) => row.kod || row.tur);
}

export const gibTotals = (rows = []) => {
  const sum = (list) => list.reduce((acc, row) => acc + Number(row.odenecek || 0), 0);
  return {
    total: sum(rows),
    damga: sum(rows.filter(isDamgaRow)),
    tdmg: sum(rows.filter((row) => row.tur === "TDMG")),
    dver: sum(rows.filter((row) => row.tur === "DVER")),
  };
};

export const fieldOf = (fields, code) => (fields || []).find((item) => item.code === code) || null;

export const gibHeader = (fields) => {
  const text = (code) => {
    const found = fieldOf(fields, code);
    return found && found.value !== null && found.value !== undefined ? String(found.value).trim() : "";
  };
  const amount = (code) => {
    const found = fieldOf(fields, code);
    if (!found || found.value === "" || found.value === null || found.value === undefined) return null;
    const n = parseAmount(found.value);
    return Number.isFinite(n) ? n : null;
  };
  return {
    tahakkukNo: text("GIB.TAHK_NO"),
    vergiDairesi: text("GIB.VDK"),
    anaKod: text("GIB.ANA_KOD"),
    anaAdi: text("GIB.ANA_ADI"),
    donem: text("GIB.DONEM_BIT"),
    toplam: amount("GIB.TOPLAM"),
  };
};

// Declaration type a slip belongs to, from its main tax code.
export const slipType = (slip) =>
  GIB_CODE_DEFAULTS[digits(slip?.ana_vergi_kodu).padStart(4, "0")] || "";