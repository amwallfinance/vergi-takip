// Payroll estimate for one employee: SGK shares, income tax withholding,
// stamp tax, net pay and total employer cost. Rates come from Settings.

const num = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

const rate = (value, fallback) => (value === null || value === undefined || value === "" ? fallback : num(value));

export function computePayroll(employee = {}, settings = null) {
  const gross = num(employee.gross_salary);
  const employeeShare = rate(settings?.employee_share, 15);
  const myo = rate(settings?.sgk_myo, 21);
  const shortTerm = rate(settings?.sgk_short_term, 2.25);
  const unemployment = rate(settings?.sgk_unemployment, 3);
  const incentiveRate = rate(settings?.sgk_5510_incentive, 2);
  const incomeTaxRate = rate(employee.income_tax_rate, 15);
  const stampRate = rate(employee.stamp_tax_rate, 0.759);

  const sgkEmployee = (gross * employeeShare) / 100;
  const employerRate = myo + shortTerm + unemployment;
  const incentive = employee.incentive_5510 ? (gross * incentiveRate) / 100 : 0;
  const sgkEmployer = Math.max((gross * employerRate) / 100 - incentive, 0);
  const incomeTax = (Math.max(gross - sgkEmployee, 0) * incomeTaxRate) / 100;
  const stampTax = (gross * stampRate) / 100;
  const totalDeductions = sgkEmployee + incomeTax + stampTax;
  const net = gross - totalDeductions;

  return {
    gross,
    sgkEmployee,
    sgkEmployer,
    employerRate,
    incentive,
    incomeTax,
    stampTax,
    totalDeductions,
    net,
    employerCost: gross + sgkEmployer,
  };
}

export function payrollTotals(employees = [], settings = null) {
  return employees.reduce(
    (acc, employee) => {
      const calc = computePayroll(employee, settings);
      return {
        headcount: acc.headcount + 1,
        gross: acc.gross + calc.gross,
        sgkEmployee: acc.sgkEmployee + calc.sgkEmployee,
        sgkEmployer: acc.sgkEmployer + calc.sgkEmployer,
        incomeTax: acc.incomeTax + calc.incomeTax,
        stampTax: acc.stampTax + calc.stampTax,
        net: acc.net + calc.net,
        employerCost: acc.employerCost + calc.employerCost,
      };
    },
    {
      headcount: 0,
      gross: 0,
      sgkEmployee: 0,
      sgkEmployer: 0,
      incomeTax: 0,
      stampTax: 0,
      net: 0,
      employerCost: 0,
    }
  );
}

export function permitDaysLeft(expiry) {
  if (!expiry) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const end = new Date(expiry);
  if (Number.isNaN(end.getTime())) return null;
  return Math.round((end - today) / 86400000);
}