// Monthly report calculation: turns a year of documents, contracts and payroll into
// per-month tax figures and year totals for the reports screen.

import { computeForecast } from "./forecast";
import { computePayroll } from "./payroll";
import { monthName } from "./auditUi";
import { rt } from "./reportsUi";
import { formatNumber } from "./format";

const num = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

// Employees on payroll during a given month: active staff whose hire date
// has already started (records without a hire date count for the whole year).
export function payrollForMonth(employees = [], settings = null, year, month) {
  const monthEnd = new Date(Number(year), month, 0);
  return employees
    .filter((e) => e.status !== "passive")
    .filter((e) => {
      if (!e.hire_date) return true;
      const hire = new Date(e.hire_date);
      return Number.isNaN(hire.getTime()) || hire <= monthEnd;
    })
    .reduce(
      (acc, employee) => {
        const calc = computePayroll(employee, settings);
        return {
          headcount: acc.headcount + 1,
          payrollCost: acc.payrollCost + calc.employerCost,
          payrollNet: acc.payrollNet + calc.net,
          payrollSgk: acc.payrollSgk + calc.sgkEmployer + calc.sgkEmployee,
          gross: acc.gross + calc.gross,
          sgkEmployee: acc.sgkEmployee + calc.sgkEmployee,
          sgkEmployer: acc.sgkEmployer + calc.sgkEmployer,
          incomeTax: acc.incomeTax + calc.incomeTax,
          stampTax: acc.stampTax + calc.stampTax,
        };
      },
      {
        headcount: 0,
        payrollCost: 0,
        payrollNet: 0,
        payrollSgk: 0,
        gross: 0,
        sgkEmployee: 0,
        sgkEmployer: 0,
        incomeTax: 0,
        stampTax: 0,
      }
    );
}

export function buildMonthlyRows({
  year,
  company,
  documents = [],
  contracts = [],
  settings = null,
  employees = [],
}) {
  const rows = [];
  for (let month = 1; month <= 12; month += 1) {
    const monthDocs = documents.filter(
      (d) => num(d.period_month) === month && num(d.period_year) === num(year)
    );
    const confirmed = monthDocs.filter((d) => d.status === "confirmed");
    const forecast = computeForecast({
      company,
      documents: confirmed,
      rentContracts: contracts,
      settings,
    });
    const payroll = payrollForMonth(employees, settings, year, month);

    rows.push({
      month,
      docs: monthDocs.length,
      confirmed: confirmed.length,
      headcount: payroll.headcount,
      payrollCost: payroll.payrollCost,
      payrollNet: payroll.payrollNet,
      payrollSgk: payroll.payrollSgk,
      gross: payroll.gross,
      sgkEmployee: payroll.sgkEmployee,
      sgkEmployer: payroll.sgkEmployer,
      incomeTax: payroll.incomeTax,
      stampTax: payroll.stampTax,
      salesNet: forecast.salesNet,
      purchaseNet: forecast.purchaseNet,
      kdvOutput: forecast.kdvOutput,
      kdvInput: forecast.kdvInput,
      kdvPayable: forecast.kdvPayable,
      kdvCarry: forecast.kdvCarry,
      rentBase: forecast.rentBase,
      rentKdv: forecast.rentKdv,
      rentSource: forecast.rentSource,
      stopaj: forecast.rentStopaj,
      profit: forecast.profit,
      taxRate: forecast.taxRate,
      estimatedTax: forecast.estimatedTax,
      total: forecast.total,
      governmentTotal: forecast.total + payroll.payrollSgk,
    });
  }
  return rows;
}

export function yearTotals(rows = []) {
  const sum = (key) => rows.reduce((acc, row) => acc + num(row[key]), 0);
  return {
    docs: sum("docs"),
    confirmed: sum("confirmed"),
    salesNet: sum("salesNet"),
    purchaseNet: sum("purchaseNet"),
    kdvOutput: sum("kdvOutput"),
    kdvInput: sum("kdvInput"),
    kdvPayable: sum("kdvPayable"),
    kdvCarry: sum("kdvCarry"),
    rentBase: sum("rentBase"),
    rentKdv: sum("rentKdv"),
    stopaj: sum("stopaj"),
    profit: sum("profit"),
    estimatedTax: sum("estimatedTax"),
    total: sum("total"),
    governmentTotal: sum("governmentTotal"),
    payrollCost: sum("payrollCost"),
    payrollNet: sum("payrollNet"),
    payrollSgk: sum("payrollSgk"),
    gross: sum("gross"),
    sgkEmployee: sum("sgkEmployee"),
    sgkEmployer: sum("sgkEmployer"),
    incomeTax: sum("incomeTax"),
    stampTax: sum("stampTax"),
  };
}

export function rowsToCsv(rows, lang) {
  const header = [
    rt(lang, "month"),
    rt(lang, "docs"),
    rt(lang, "confirmed"),
    rt(lang, "sales"),
    rt(lang, "kdv_output"),
    rt(lang, "kdv_input"),
    rt(lang, "kdv_payable"),
    rt(lang, "stopaj"),
    rt(lang, "total"),
    rt(lang, "gov_total"),
    rt(lang, "payroll_cost"),
  ];

  const body = rows.map((row) => [
    monthName(lang, row.month),
    row.docs,
    row.confirmed,
    formatNumber(row.salesNet),
    formatNumber(row.kdvOutput),
    formatNumber(row.kdvInput),
    formatNumber(row.kdvPayable),
    formatNumber(row.stopaj),
    formatNumber(row.total),
    formatNumber(row.governmentTotal),
    formatNumber(row.payrollCost),
  ]);

  return [header, ...body].map((line) => line.join(";")).join("\n");
}