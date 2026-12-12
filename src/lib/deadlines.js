// Upcoming legal tax deadlines (Turkey) derived from the app settings.

import moment from "moment";

const MONTH_HORIZON = 3;
const HORIZON_DAYS = 75;

function dayInMonth(year, monthIndex, day) {
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  return new Date(year, monthIndex, Math.min(Math.max(1, Number(day) || 1), lastDay));
}

export function upcomingDeadlines(company, settings, from = new Date(), horizonDays = HORIZON_DAYS) {
  const s = settings || {};
  const today = moment(from).startOf("day");
  const horizon = moment(today).add(horizonDays, "days");
  const list = [];

  const add = (key, date) => {
    const m = moment(date).startOf("day");
    if (m.isBefore(today) || m.isAfter(horizon)) return;
    list.push({ key, date: m, days: m.diff(today, "days") });
  };

  const kdvDay = Number(s.deadline_kdv) || 28;
  const muhtasarDay = Number(s.deadline_muhtasar) || 26;
  const quarterly = company?.muhtasar_period === "quarterly";

  for (let i = 0; i <= MONTH_HORIZON; i += 1) {
    const base = moment(today).add(i, "month");
    const y = base.year();
    const mi = base.month();

    add("kdv", dayInMonth(y, mi, kdvDay));

    if (!quarterly || mi % 3 === 1) {
      add("muhtasar", dayInMonth(y, mi, muhtasarDay));
    }

    if (company?.sgk_workplace_no) {
      add("sgk", new Date(y, mi + 1, 0));
    }

    if (mi % 3 === 1) {
      add("gkv", dayInMonth(y, mi, 17));
    }
  }

  const year = today.year();
  [year, year + 1].forEach((y) => {
    if (company?.company_type === "kurumlar") add("kurumlar", new Date(y, 3, 30));
    else add("gelir", new Date(y, 2, 31));
  });

  return list.sort((a, b) => a.date.valueOf() - b.date.valueOf());
}

export function nextDeadlines(company, settings, count = 2) {
  return upcomingDeadlines(company, settings).slice(0, count);
}