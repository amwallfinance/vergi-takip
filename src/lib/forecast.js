// Estimates the periodic tax liability of a company from its confirmed documents,
// rent contracts and the app settings.

const num = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

function rentBaseOf(contract) {
  const amount = num(contract.monthly_rent_amount);
  if (contract.payment_frequency === "annually") return amount / 12;
  return amount;
}

export function computeForecast({ company, documents = [], rentContracts = [], settings = {} }) {
  const totals = {
    salesNet: 0,
    salesKdv: 0,
    purchaseNet: 0,
    purchaseKdv: 0,
    payrollCost: 0,
    rentReceiptNet: 0,
    rentReceiptKdv: 0,
    rentReceiptStopaj: 0,
  };

  const cfg = settings || {};

  (documents || []).forEach((doc) => {
    const net = num(doc.net_amount);
    const kdv = num(doc.kdv_amount);
    switch (doc.doc_type) {
      case "sales_invoice":
        totals.salesNet += net;
        totals.salesKdv += kdv;
        break;
      case "purchase_invoice":
        totals.purchaseNet += net;
        totals.purchaseKdv += kdv;
        break;
      case "payroll":
        totals.payrollCost += num(doc.total_amount) || net;
        break;
      case "rent_receipt":
        totals.rentReceiptNet += net;
        totals.rentReceiptKdv += kdv;
        totals.rentReceiptStopaj += num(doc.stopaj_amount);
        break;
      default:
        break;
    }
  });

  const stopajRate = num(cfg.rent_stopaj_rate) || 20;
  const rentKdvRate = 20;

  let rentBase = 0;
  let rentStopaj = 0;
  let rentKdv = 0;
  let rentSource = "documents";

  if (totals.rentReceiptNet > 0) {
    rentBase = totals.rentReceiptNet;
    rentStopaj = totals.rentReceiptStopaj;
    rentKdv = totals.rentReceiptKdv;
  } else if ((rentContracts || []).length > 0) {
    rentSource = "contracts";
    (rentContracts || []).forEach((contract) => {
      const base = rentBaseOf(contract);
      rentBase += base;
      if (contract.landlord_type === "individual") rentStopaj += (base * stopajRate) / 100;
      else rentKdv += (base * rentKdvRate) / 100;
    });
  } else {
    rentSource = "none";
  }

  const kdvOutput = totals.salesKdv;
  const kdvInput = totals.purchaseKdv + rentKdv;
  const kdvPayable = Math.max(0, kdvOutput - kdvInput);
  const kdvCarry = Math.max(0, kdvInput - kdvOutput);

  const profit = totals.salesNet - totals.purchaseNet - totals.payrollCost - rentBase;
  const isCorporate = company?.company_type === "kurumlar";
  const taxRate = isCorporate
    ? num(cfg.corporate_tax_rate) || 25
    : num(cfg.gkv_rate_sahis) || 15;
  const estimatedTax = profit > 0 ? (profit * taxRate) / 100 : 0;

  const total = kdvPayable + rentStopaj + estimatedTax;

  return {
    ...totals,
    rentBase,
    rentStopaj,
    rentKdv,
    rentSource,
    kdvOutput,
    kdvInput,
    kdvPayable,
    kdvCarry,
    profit,
    isCorporate,
    taxRate,
    estimatedTax,
    total,
    stopajRate,
  };
}