// Number formatting in Turkish style: 1.234.567,89 — used in all languages.
// Currency is TL (₺).

const trGroup = (digits) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

export function formatNumber(value, decimals = 2) {
  if (value === null || value === undefined || value === "" || isNaN(Number(value))) {
    return "—";
  }
  const n = Number(value);
  const fixed = Math.abs(n).toFixed(decimals);
  const [intPart, decPart] = fixed.split(".");
  const grouped = trGroup(intPart);
  const sign = n < 0 ? "-" : "";
  return decimals > 0 ? `${sign}${grouped},${decPart}` : `${sign}${grouped}`;
}

export function formatCurrency(value, decimals = 2) {
  if (value === null || value === undefined || value === "" || isNaN(Number(value))) {
    return "—";
  }
  return `${formatNumber(value, decimals)} ₺`;
}

export function formatPercent(value, decimals = 1) {
  if (value === null || value === undefined || value === "" || isNaN(Number(value))) {
    return "—";
  }
  return `${formatNumber(value, decimals)}%`;
}

// Accepts Turkish (1.234,56) and plain (1234.56) input from text fields.
export function parseAmount(input) {
  if (input === null || input === undefined || input === "") return 0;
  if (typeof input === "number") return isNaN(input) ? 0 : input;
  let s = String(input).trim().replace(/[₺$\s]/g, "");
  if (!s) return 0;
  const lastComma = s.lastIndexOf(",");
  const lastDot = s.lastIndexOf(".");
  if (lastComma > -1 && lastDot > -1) {
    s = lastComma > lastDot ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  } else if (lastComma > -1) {
    const decimals = s.length - lastComma - 1;
    s = decimals === 3 ? s.replace(/,/g, "") : s.replace(",", ".");
  }
  const n = Number(s.replace(/[^0-9.-]/g, ""));
  return isNaN(n) ? 0 : n;
}

export function parseNumber(str) {
  if (typeof str === "number") return str;
  if (!str) return 0;
  // Convert Turkish format "1.234.567,89" to number
  const cleaned = String(str).replace(/\./g, "").replace(",", ".");
  const n = Number(cleaned);
  return isNaN(n) ? 0 : n;
}