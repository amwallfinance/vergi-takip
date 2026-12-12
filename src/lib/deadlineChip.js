// Days-remaining helpers shared by the dashboard deadline table and company cards.

export function daysLeft(iso) {
  if (!iso) return null;
  const due = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(due.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((due - today) / 86400000);
}

export function formatDate(iso) {
  if (!iso) return "—";
  const [y, m, d] = String(iso).split("-");
  return d && m && y ? `${d}.${m}.${y}` : String(iso);
}

export const CHIP_CLASS = {
  red: "bg-destructive/10 text-foreground",
  amber: "bg-traffic-amber/15 text-foreground",
  green: "bg-traffic-green/15 text-foreground",
  muted: "bg-muted text-muted-foreground",
};

export const DOT_CLASS = {
  red: "bg-destructive",
  amber: "bg-traffic-amber",
  green: "bg-traffic-green",
  muted: "bg-muted-foreground",
};

export function chipTone(days) {
  if (days === null) return "muted";
  if (days <= 7) return "red";
  if (days <= 21) return "amber";
  return "green";
}

export function daysText(lang, days) {
  if (days === null) return "—";
  const n = Math.abs(days);
  if (lang === "tr") {
    if (days < 0) return `${n} gün gecikti`;
    return days === 0 ? "bugün" : `${n} gün kaldı`;
  }
  if (lang === "en") {
    if (days < 0) return `${n}d overdue`;
    return days === 0 ? "today" : `in ${n}d`;
  }
  if (days < 0) return `متأخر ${n} يوم`;
  return days === 0 ? "اليوم" : `بعد ${n} يوم`;
}