// Report 5 data: which declarations were filed or paid after their legal
// deadline, and the estimated late interest on each unpaid amount.
import { declarationAmount } from "./reportLedger";
import { daysBetween, isApproved, periodDeadline } from "./reportPeriods";
import { slipType } from "./gib";

const num = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

const samePeriod = (doc, periodYear, periodMonth) =>
  num(doc.period_year) === num(periodYear) &&
  (periodMonth == null || num(doc.period_month) === num(periodMonth));

const periodsOfYear = (rule) => {
  if (rule.periodicity === "annual") return [null];
  if (rule.periodicity === "quarterly") return [3, 6, 9, 12];
  return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
};

// A MAKBUZ is matched to a declaration by company + period + amount.
export function matchReceipt(receipts = [], declaration) {
  if (!declaration) return null;
  const amount = declarationAmount(declaration);
  return (
    receipts.find(
      (receipt) =>
        receipt.company === declaration.company &&
        samePeriod(receipt, declaration.period_year, declaration.period_month) &&
        Math.abs(num(receipt.total_amount) - amount) <= 1
    ) || null
  );
}

export function buildLateRows({
  companies = [],
  calendar = [],
  declarations = [],
  receipts = [],
  slips = [],
  year,
  rate = 0,
  today = new Date(),
}) {
  const rows = [];

  companies.forEach((company) => {
    calendar
      .filter((rule) => rule.active !== false)
      .forEach((rule) => {
        periodsOfYear(rule).forEach((periodMonth) => {
          const filed =
            declarations
              .filter(
                (doc) =>
                  doc.company === company.id &&
                  doc.doc_type === rule.doc_type &&
                  samePeriod(doc, year, periodMonth) &&
                  isApproved(doc)
              )
              .sort((a, b) => new Date(a.approved_at || 0) - new Date(b.approved_at || 0))[0] || null;

          // The vade printed on the GİB accrual slip is the real deadline; the
          // calendar estimate is only used when no slip exists. A slip proves
          // the debt, never the payment: a MAKBUZ is still required.
          const slip =
            slips.find(
              (item) =>
                item.company === company.id &&
                samePeriod(item, year, periodMonth) &&
                (item.linked_document === filed?.id || slipType(item) === rule.doc_type)
            ) || null;
          const deadline = slip?.due_date
            ? new Date(slip.due_date)
            : periodDeadline(rule, year, periodMonth);
          if (!deadline || deadline > today) return;

          const receipt = matchReceipt(receipts, filed) || (slip ? matchReceipt(receipts, slip) : null);
          const amount = filed ? declarationAmount(filed) : num(slip?.total_amount);
          const filedDate = filed?.approved_at ? new Date(filed.approved_at) : null;
          const paidDate = receipt ? new Date(receipt.approved_at || receipt.created_date) : null;

          const filingLate = filedDate ? Math.max(daysBetween(deadline, filedDate), 0) : daysBetween(deadline, today);
          const paymentLate = paidDate ? Math.max(daysBetween(deadline, paidDate), 0) : daysBetween(deadline, today);
          const interest = amount > 0 && paymentLate > 0 ? (amount * (num(rate) / 100) * paymentLate) / 30 : 0;

          const lateFiling = filingLate > 0;
          const latePayment = amount > 0 && paymentLate > 0;
          if (!lateFiling && !latePayment) return;

          rows.push({
            companyId: company.id,
            companyName: company.name,
            docType: rule.doc_type,
            periodYear: num(year),
            periodMonth,
            deadline,
            filedDate,
            paidDate,
            filingLate,
            paymentLate: amount > 0 ? paymentLate : 0,
            amount,
            interest,
            documentId: filed?.id || null,
            receiptId: receipt?.id || null,
            notFiled: !filed,
            notPaid: !receipt,
          });
        });
      });
  });

  return rows.sort((a, b) => b.interest - a.interest || a.deadline - b.deadline);
}

export function lateTotals(rows = []) {
  return rows.reduce(
    (acc, row) => ({
      amount: acc.amount + num(row.amount),
      interest: acc.interest + num(row.interest),
      count: acc.count + 1,
    }),
    { amount: 0, interest: 0, count: 0 }
  );
}

export function totalsByCompany(rows = []) {
  const map = new Map();
  rows.forEach((row) => {
    const entry = map.get(row.companyId) || {
      companyId: row.companyId,
      companyName: row.companyName,
      amount: 0,
      interest: 0,
      count: 0,
    };
    entry.amount += num(row.amount);
    entry.interest += num(row.interest);
    entry.count += 1;
    map.set(row.companyId, entry);
  });
  return [...map.values()].sort((a, b) => b.interest - a.interest);
}