// Small shared helpers of the overview dashboard: status colors, compact money
// labels and relative times. Presentation only — no business logic.
import { formatNumber } from "./format";
import { fmtDate } from "./reportPeriods";

// Turkish month initials of the chart axis: Ocak .. Aralık.
export const MONTH_INITIALS = ["O", "Ş", "M", "N", "M", "H", "T", "A", "E", "E", "K", "A"];

export const tl = (value, decimals = 2) => `₺${formatNumber(value, decimals)}`;

// Compact TL label for an axis: ₺0, ₺50B (bin), ₺1,2Mn (milyon).
export const compactTl = (value) => {
  const n = Number(value) || 0;
  const abs = Math.abs(n);
  if (abs >= 1000000) return `₺${formatNumber(n / 1000000, abs % 1000000 === 0 ? 0 : 1)}Mn`;
  if (abs >= 1000) return `₺${formatNumber(n / 1000, 0)}B`;
  return `₺${formatNumber(n, 0)}`;
};

// Status is never carried by color alone: the dot goes with its label.
export const STATUS = {
  approved: { dot: "bg-traffic-green", key: "rep.board.approved" },
  draft: { dot: "bg-traffic-amber", key: "rep.board.draft" },
  needs_type: { dot: "bg-traffic-amber", key: "rep.board.needs_type" },
  missing: { dot: "bg-[#94A3B8]", key: "rep.missing" },
  late: { dot: "bg-traffic-red", key: "rep.board.late" },
};

export const docState = (doc) => {
  if (!doc) return "missing";
  if (doc.status === "approved" || doc.status === "approved_with_note") return "approved";
  if (doc.status === "draft") return "draft";
  return "needs_type";
};

export function timeAgo(value, t) {
  if (!value) return "";
  const stamp = new Date(value).getTime();
  if (Number.isNaN(stamp)) return "";
  const minutes = Math.max(Math.round((Date.now() - stamp) / 60000), 0);
  if (minutes < 1) return t("rep.ov.justNow");
  if (minutes < 60) return `${minutes} ${t("rep.ov.min")}`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} ${t("rep.ov.hour")}`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} ${t("rep.ov.day")}`;
  return fmtDate(value);
}