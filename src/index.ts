// finworth — Indian financial calculators for JS/TS
// Works in React, React Native, Node.js — zero dependencies

// === CORE ===

export function xirr(cashflows: [Date, number][], guess = 0.1, maxIter = 1000, tol = 1e-6): number {
  if (cashflows.length < 2) return 0;
  const d0 = Math.min(...cashflows.map(([d]) => d.getTime()));
  const years = cashflows.map(([d]) => (d.getTime() - d0) / (365.25 * 86400000));
  const amounts = cashflows.map(([, a]) => a);
  let rate = guess;
  for (let i = 0; i < maxIter; i++) {
    let npv = 0, dnpv = 0;
    for (let j = 0; j < amounts.length; j++) {
      npv += amounts[j] / Math.pow(1 + rate, years[j]);
      dnpv += -years[j] * amounts[j] / Math.pow(1 + rate, years[j] + 1);
    }
    if (Math.abs(dnpv) < 1e-12) break;
    const newRate = rate - npv / dnpv;
    if (Math.abs(newRate - rate) < tol) return round(newRate, 6);
    rate = newRate;
  }
  return round(rate, 6);
}

export function cagr(initial: number, final: number, years: number): number {
  if (initial <= 0 || years <= 0) return 0;
  return round(Math.pow(final / initial, 1 / years) - 1, 6);
}

export function absoluteReturn(invested: number, current: number): number {
  if (invested <= 0) return 0;
  return round((current - invested) / invested, 6);
}

export function inflationAdjusted(nominalReturn: number, inflation: number): number {
  return round((1 + nominalReturn) / (1 + inflation) - 1, 6);
}

// === MUTUAL FUNDS ===

export function sipMaturity(monthly: number, rate: number, years: number) {
  const n = years * 12, r = rate / 12;
  const fv = r === 0 ? monthly * n : monthly * (((1 + r) ** n - 1) / r) * (1 + r);
  const invested = monthly * n;
  return { invested: Math.round(invested), returns: Math.round(fv - invested), maturity: Math.round(fv) };
}

export function swpProjection(corpus: number, monthlyWithdrawal: number, rate: number, years: number) {
  const r = rate / 12;
  let balance = corpus, totalWithdrawn = 0, months = 0;
  for (let m = 0; m < years * 12; m++) {
    balance *= (1 + r);
    if (balance < monthlyWithdrawal) { totalWithdrawn += balance; months = m + 1; balance = 0; break; }
    balance -= monthlyWithdrawal; totalWithdrawn += monthlyWithdrawal; months = m + 1;
  }
  return { totalWithdrawn: Math.round(totalWithdrawn), remainingCorpus: Math.round(balance), monthsSustainable: months, corpusExhausted: balance <= 0 };
}

export function mfCapitalGains(buyNav: number, sellNav: number, units: number, holdingDays: number, fundType: 'equity' | 'debt' = 'equity') {
  const buyValue = buyNav * units, sellValue = sellNav * units, gain = sellValue - buyValue;
  if (fundType === 'equity') {
    if (holdingDays > 365) {
      const exempt = Math.min(Math.max(gain, 0), 125000);
      const taxable = Math.max(gain - exempt, 0);
      return { buyValue: r2(buyValue), sellValue: r2(sellValue), gain: r2(gain), gainType: 'LTCG' as const, taxableGain: r2(taxable), taxRate: 0.125, taxAmount: r2(taxable * 0.125) };
    }
    const taxable = Math.max(gain, 0);
    return { buyValue: r2(buyValue), sellValue: r2(sellValue), gain: r2(gain), gainType: 'STCG' as const, taxableGain: r2(taxable), taxRate: 0.20, taxAmount: r2(taxable * 0.20) };
  }
  const gainType = holdingDays > 730 ? 'LTCG' : 'STCG';
  return { buyValue: r2(buyValue), sellValue: r2(sellValue), gain: r2(gain), gainType, taxableGain: r2(Math.max(gain, 0)), taxRate: null, taxAmount: null };
}

// === FD ===

export function fdMaturity(principal: number, rate: number, years: number, compounding: 'quarterly' | 'monthly' | 'half-yearly' | 'yearly' = 'quarterly') {
  const freq = { monthly: 12, quarterly: 4, 'half-yearly': 2, yearly: 1 }[compounding];
  const maturity = principal * Math.pow(1 + rate / freq, freq * years);
  return { principal: Math.round(principal), maturity: Math.round(maturity), interestEarned: Math.round(maturity - principal), effectiveRate: round((maturity / principal) ** (1 / years) - 1, 6) };
}

export function fdPostTax(principal: number, rate: number, years: number, taxSlab = 0.3, compounding: 'quarterly' | 'monthly' | 'half-yearly' | 'yearly' = 'quarterly') {
  const pre = fdMaturity(principal, rate, years, compounding);
  const totalTax = Math.round(pre.interestEarned * taxSlab);
  const postTaxMaturity = principal + pre.interestEarned - totalTax;
  return { preTaxMaturity: pre.maturity, postTaxMaturity: Math.round(postTaxMaturity), interestEarned: pre.interestEarned, taxDeducted: totalTax, postTaxRate: round((postTaxMaturity / principal) ** (1 / years) - 1, 6) };
}

// === RD ===

export function rdMaturity(monthly: number, rate: number, years: number) {
  const n = years * 12, r = rate / 4;
  let maturity = 0;
  for (let m = 1; m <= n; m++) maturity += monthly * Math.pow(1 + r, (n - m + 1) / 3);
  const invested = monthly * n;
  return { invested: Math.round(invested), maturity: Math.round(maturity), interestEarned: Math.round(maturity - invested) };
}

// === PPF ===

export function ppfMaturity(yearly: number, rate = 0.071, years = 15) {
  yearly = Math.min(yearly, 150000);
  let balance = 0, totalInvested = 0;
  for (let y = 0; y < years; y++) { balance += yearly; balance *= (1 + rate); totalInvested += yearly; }
  return { invested: Math.round(totalInvested), maturity: Math.round(balance), interestEarned: Math.round(balance - totalInvested) };
}

// === NPS ===

export function npsMaturity(monthly: number, rate = 0.10, years = 30, annuityPercent = 0.40) {
  annuityPercent = Math.max(annuityPercent, 0.40);
  const n = years * 12, r = rate / 12;
  const corpus = r === 0 ? monthly * n : monthly * (((1 + r) ** n - 1) / r) * (1 + r);
  const invested = monthly * n;
  const annuityCorpus = corpus * annuityPercent, lumpsum = corpus * (1 - annuityPercent);
  return { invested: Math.round(invested), totalCorpus: Math.round(corpus), lumpsumWithdrawal: Math.round(lumpsum), annuityCorpus: Math.round(annuityCorpus), monthlyPension: Math.round(annuityCorpus * 0.06 / 12) };
}

// === EPF ===

export function epfMaturity(basicDa: number, rate = 0.081, years = 30, annualIncrement = 0.05, contributeOnFull = false) {
  let balance = 0, totalEmployee = 0, totalEmployer = 0, basic = basicDa;
  for (let y = 0; y < years; y++) {
    const base = contributeOnFull ? basic : Math.min(basic, 15000);
    const emp = base * 0.12 * 12, er = base * 0.0367 * 12;
    balance += emp + er; balance *= (1 + rate);
    totalEmployee += emp; totalEmployer += er; basic *= (1 + annualIncrement);
  }
  return { totalCorpus: Math.round(balance), employeeContribution: Math.round(totalEmployee), employerContribution: Math.round(totalEmployer), interestEarned: Math.round(balance - totalEmployee - totalEmployer) };
}

// === EMI ===

export function emi(principal: number, rate: number, years: number) {
  const n = years * 12, r = rate / 12;
  const monthly = r === 0 ? principal / n : principal * r * (1 + r) ** n / ((1 + r) ** n - 1);
  const total = monthly * n;
  return { principal: Math.round(principal), emi: Math.round(monthly), totalPayment: Math.round(total), totalInterest: Math.round(total - principal), tenureMonths: n };
}

export function emiAmortization(principal: number, rate: number, years: number) {
  const n = years * 12, r = rate / 12;
  const monthly = r === 0 ? principal / n : principal * r * (1 + r) ** n / ((1 + r) ** n - 1);
  let balance = principal;
  const schedule: { year: number; principalPaid: number; interestPaid: number; balance: number }[] = [];
  for (let y = 1; y <= years; y++) {
    let yp = 0, yi = 0;
    for (let m = 0; m < 12; m++) { const ip = balance * r; const pp = monthly - ip; balance -= pp; yp += pp; yi += ip; }
    schedule.push({ year: y, principalPaid: Math.round(yp), interestPaid: Math.round(yi), balance: Math.round(Math.max(balance, 0)) });
  }
  return schedule;
}

// === GRATUITY ===

export function gratuity(basicDa: number, yearsOfService: number, employeeType: 'private' | 'government' | 'fixed-term' = 'private') {
  const completed = Math.round(yearsOfService);
  const amount = employeeType === 'government' ? basicDa * 15 * completed / 30 : basicDa * 15 * completed / 26;
  const taxExempt = Math.min(amount, 2000000);
  // Labour Code: fixed-term workers eligible pro-rata (no 5-year minimum)
  const eligible = employeeType === 'fixed-term' ? true : yearsOfService >= 5;
  return { eligible, gratuityAmount: Math.round(amount), taxExempt: Math.round(taxExempt), taxable: Math.round(Math.max(amount - 2000000, 0)) };
}

// === SALARY ===

export function hraExemption(basic: number, hraReceived: number, rentPaid: number, metro = true) {
  const ab = basic * 12, ah = hraReceived * 12, ar = rentPaid * 12;
  const pct = ab * (metro ? 0.50 : 0.40), rentMinus = Math.max(ar - ab * 0.10, 0);
  const exempt = Math.min(ah, pct, rentMinus);
  return { annualHraReceived: Math.round(ah), exemptAmount: Math.round(exempt), taxableHra: Math.round(ah - exempt) };
}

export function salaryBreakup(ctc: number, metro = true, epfOnFull = false) {
  // Labour Code compliant: Basic ≥ 50% of gross wages
  const basicMonthly = Math.round(ctc * 0.50 / 12);
  const hraMonthly = Math.round(basicMonthly * (metro ? 0.50 : 0.40));
  const epfBase = epfOnFull ? basicMonthly : Math.min(basicMonthly, 15000);
  const employeePf = epfBase * 0.12 * 12;
  const employerPf = epfBase * 0.12 * 12;
  const employerPension = Math.min(epfBase, 15000) * 0.0833 * 12;
  const gratuityAnnual = Math.round(basicMonthly * 15 / 26);
  const grossMonthly = Math.round(ctc / 12);
  const esiApplicable = grossMonthly <= 21000;
  const esiEmployee = esiApplicable ? Math.round(grossMonthly * 0.0075 * 12) : 0;
  const esiEmployer = esiApplicable ? Math.round(grossMonthly * 0.0325 * 12) : 0;
  const specialAllowance = ctc - basicMonthly * 12 - hraMonthly * 12 - Math.round(employerPf) - Math.round(employerPension) - gratuityAnnual - esiEmployer;
  const inHandAnnual = basicMonthly * 12 + hraMonthly * 12 + Math.max(specialAllowance, 0) - Math.round(employeePf) - esiEmployee;
  return {
    basicAnnual: basicMonthly * 12,
    basicMonthly,
    hraAnnual: hraMonthly * 12,
    hraMonthly,
    specialAllowance: Math.round(Math.max(specialAllowance, 0)),
    employeePf: Math.round(employeePf),
    employerPf: Math.round(employerPf),
    employerPension: Math.round(employerPension),
    gratuityProvision: gratuityAnnual,
    esiEmployee,
    esiEmployer,
    esiApplicable,
    grossAnnual: ctc,
    inHandAnnual: Math.round(inHandAnnual),
    inHandMonthly: Math.round(inHandAnnual / 12),
    note: 'Labour Code compliant (Basic ≥ 50% of gross wages)'
  };
}

export function esiContribution(grossMonthly: number) {
  if (grossMonthly > 21000) return { applicable: false, employee: 0, employer: 0, total: 0 };
  const employee = Math.round(grossMonthly * 0.0075);
  const employer = Math.round(grossMonthly * 0.0325);
  return { applicable: true, employee, employer, total: employee + employer, annualEmployee: employee * 12, annualEmployer: employer * 12 };
}

// === PLANNING ===

export function ssyMaturity(yearly: number, rate = 0.082, depositYears = 15) {
  yearly = Math.max(Math.min(yearly, 150000), 250);
  let balance = 0, invested = 0;
  for (let y = 0; y < depositYears; y++) { balance += yearly; balance *= (1 + rate); invested += yearly; }
  for (let y = 0; y < 21 - depositYears; y++) balance *= (1 + rate);
  return { invested: Math.round(invested), maturity: Math.round(balance), interestEarned: Math.round(balance - invested) };
}

export function lumpsumMaturity(amount: number, rate: number, years: number) {
  const maturity = amount * (1 + rate) ** years;
  return { invested: Math.round(amount), returns: Math.round(maturity - amount), maturity: Math.round(maturity) };
}

export function futureCost(currentCost: number, inflation = 0.06, years = 20) {
  const future = currentCost * (1 + inflation) ** years;
  return { currentCost: Math.round(currentCost), futureCost: Math.round(future), multiplier: round(future / currentCost, 2) };
}

export function retirementCorpus(monthlyExpense: number, currentAge = 30, retirementAge = 60, lifeExpectancy = 85, inflation = 0.06, postRetirementReturn = 0.07) {
  const ytr = retirementAge - currentAge, yir = lifeExpectancy - retirementAge;
  const futureMonthly = monthlyExpense * (1 + inflation) ** ytr, futureAnnual = futureMonthly * 12;
  const realReturn = (1 + postRetirementReturn) / (1 + inflation) - 1;
  const corpus = realReturn > 0 ? futureAnnual * (1 - (1 + realReturn) ** -yir) / realReturn : futureAnnual * yir;
  const r = 0.12 / 12, n = ytr * 12;
  const sip = corpus / (((1 + r) ** n - 1) / r * (1 + r));
  return { expenseAtRetirement: Math.round(futureMonthly), corpusNeeded: Math.round(corpus), monthlySipNeeded: Math.round(sip) };
}

// === TAX ===

export function incomeTaxSlab(income: number, regime: 'old' | 'new' = 'new', fy = '2025-26') {
  let slabs: readonly (readonly [number, number])[];
  let stdDeduction: number;
  let rebateLimit: number;

  if (regime === 'new') {
    if (fy === '2025-26') {
      slabs = [[400000, 0], [400000, 0.05], [400000, 0.10], [400000, 0.15], [400000, 0.20], [400000, 0.25], [Infinity, 0.30]];
      stdDeduction = 75000;
      rebateLimit = 1200000;
    } else {
      // FY 2024-25
      slabs = [[300000, 0], [400000, 0.05], [300000, 0.10], [200000, 0.15], [300000, 0.20], [Infinity, 0.30]];
      stdDeduction = 75000;
      rebateLimit = 700000;
    }
  } else {
    slabs = [[250000, 0], [250000, 0.05], [500000, 0.20], [Infinity, 0.30]];
    stdDeduction = 50000;
    rebateLimit = 500000;
  }

  const taxable = Math.max(income - stdDeduction, 0);
  let tax = 0, remaining = taxable;
  for (const [limit, rate] of slabs) { if (remaining <= 0) break; const t = Math.min(remaining, limit); tax += t * rate; remaining -= t; }
  if (taxable <= rebateLimit) tax = 0;
  const cess = tax * 0.04;
  return { taxableIncome: Math.round(taxable), tax: Math.round(tax), cess: Math.round(cess), totalTax: Math.round(tax + cess), effectiveRate: income > 0 ? round((tax + cess) / income, 6) : 0 };
}

export function stt(value: number, tradeType: 'equity_delivery' | 'equity_intraday' | 'futures' | 'options' = 'equity_delivery'): number {
  const rates = { equity_delivery: 0.001, equity_intraday: 0.00025, futures: 0.000125, options: 0.000625 };
  return r2(value * (rates[tradeType] ?? 0));
}

export function stockPnl(buyPrice: number, sellPrice: number, quantity: number, tradeType: 'delivery' | 'intraday' = 'delivery', brokeragePerOrder = 20) {
  const buyValue = buyPrice * quantity, sellValue = sellPrice * quantity, grossPnl = sellValue - buyValue;
  const brokerage = brokeragePerOrder * 2;
  const sttCharge = tradeType === 'delivery' ? sellValue * 0.001 : sellValue * 0.00025;
  const exchangeTxn = (buyValue + sellValue) * 0.0000297;
  const gst = (brokerage + exchangeTxn) * 0.18;
  const stampDuty = buyValue * (tradeType === 'delivery' ? 0.00015 : 0.00003);
  const dpCharge = tradeType === 'delivery' ? 15.93 : 0;
  const totalCharges = brokerage + sttCharge + exchangeTxn + gst + stampDuty + dpCharge;
  return { buyValue: r2(buyValue), sellValue: r2(sellValue), grossPnl: r2(grossPnl), netPnl: r2(grossPnl - totalCharges), charges: { brokerage: r2(brokerage), stt: r2(sttCharge), gst: r2(gst), stampDuty: r2(stampDuty), total: r2(totalCharges) } };
}

// === HELPERS ===

function round(n: number, decimals: number): number { const f = 10 ** decimals; return Math.round(n * f) / f; }
function r2(n: number): number { return Math.round(n * 100) / 100; }
