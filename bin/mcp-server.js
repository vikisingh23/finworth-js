#!/usr/bin/env node
"use strict";
const fw = require("../dist/index.js");

const TOOLS = [
  { name: "sip_maturity", fn: (a) => fw.sipMaturity(a.monthly, a.rate, a.years), desc: "Calculate SIP future value", params: { monthly: "number", rate: "number", years: "number" }, req: ["monthly", "rate", "years"] },
  { name: "fd_maturity", fn: (a) => fw.fdMaturity(a.principal, a.rate, a.years, a.compounding), desc: "Fixed Deposit maturity", params: { principal: "number", rate: "number", years: "number" }, req: ["principal", "rate", "years"] },
  { name: "rd_maturity", fn: (a) => fw.rdMaturity(a.monthly, a.rate, a.years), desc: "Recurring Deposit maturity", params: { monthly: "number", rate: "number", years: "number" }, req: ["monthly", "rate", "years"] },
  { name: "ppf_maturity", fn: (a) => fw.ppfMaturity(a.yearly, a.rate, a.years), desc: "PPF maturity (15yr, tax-free)", params: { yearly: "number" }, req: ["yearly"] },
  { name: "nps_maturity", fn: (a) => fw.npsMaturity(a.monthly, a.rate, a.years), desc: "NPS corpus and pension", params: { monthly: "number", rate: "number", years: "number" }, req: ["monthly", "years"] },
  { name: "epf_maturity", fn: (a) => fw.epfMaturity(a.basicDa, a.rate, a.years), desc: "EPF corpus with employer match", params: { basicDa: "number", years: "number" }, req: ["basicDa", "years"] },
  { name: "emi", fn: (a) => fw.emi(a.principal, a.rate, a.years), desc: "Loan EMI calculator", params: { principal: "number", rate: "number", years: "number" }, req: ["principal", "rate", "years"] },
  { name: "emi_amortization", fn: (a) => fw.emiAmortization(a.principal, a.rate, a.years), desc: "Year-wise amortization schedule", params: { principal: "number", rate: "number", years: "number" }, req: ["principal", "rate", "years"] },
  { name: "gratuity", fn: (a) => fw.gratuity(a.basicDa, a.yearsOfService, a.employeeType), desc: "Gratuity calculation", params: { basicDa: "number", yearsOfService: "number" }, req: ["basicDa", "yearsOfService"] },
  { name: "hra_exemption", fn: (a) => fw.hraExemption(a.basic, a.hraReceived, a.rentPaid, a.metro), desc: "HRA tax exemption", params: { basic: "number", hraReceived: "number", rentPaid: "number", metro: "boolean" }, req: ["basic", "hraReceived", "rentPaid"] },
  { name: "income_tax", fn: (a) => fw.incomeTaxSlab(a.income, a.regime, a.fy), desc: "Income tax (old+new regime, 2019-2025)", params: { income: "number", regime: "string", fy: "string" }, req: ["income"] },
  { name: "stock_pnl", fn: (a) => fw.stockPnl(a.buyPrice, a.sellPrice, a.quantity, a.tradeType), desc: "Stock P&L with all charges", params: { buyPrice: "number", sellPrice: "number", quantity: "number" }, req: ["buyPrice", "sellPrice", "quantity"] },
  { name: "mf_capital_gains", fn: (a) => fw.mfCapitalGains(a.buyNav, a.sellNav, a.units, a.holdingDays, a.fundType), desc: "MF capital gains tax", params: { buyNav: "number", sellNav: "number", units: "number", holdingDays: "number" }, req: ["buyNav", "sellNav", "units", "holdingDays"] },
  { name: "swp_projection", fn: (a) => fw.swpProjection(a.corpus, a.monthlyWithdrawal, a.rate, a.years), desc: "SWP sustainability projection", params: { corpus: "number", monthlyWithdrawal: "number", rate: "number", years: "number" }, req: ["corpus", "monthlyWithdrawal", "rate", "years"] },
  { name: "ssy_maturity", fn: (a) => fw.ssyMaturity(a.yearly), desc: "Sukanya Samriddhi maturity", params: { yearly: "number" }, req: ["yearly"] },
  { name: "lumpsum_maturity", fn: (a) => fw.lumpsumMaturity(a.amount, a.rate, a.years), desc: "One-time investment future value", params: { amount: "number", rate: "number", years: "number" }, req: ["amount", "rate", "years"] },
  { name: "future_cost", fn: (a) => fw.futureCost(a.currentCost, a.inflation, a.years), desc: "Inflation-adjusted future cost", params: { currentCost: "number", inflation: "number", years: "number" }, req: ["currentCost", "years"] },
  { name: "retirement_corpus", fn: (a) => fw.retirementCorpus(a.monthlyExpense, a.currentAge, a.retirementAge), desc: "Retirement corpus + SIP needed", params: { monthlyExpense: "number", currentAge: "number", retirementAge: "number" }, req: ["monthlyExpense"] },
  { name: "xirr", fn: (a) => fw.xirr(a.cashflows.map(([d, v]) => [new Date(d), v])), desc: "XIRR for irregular cashflows", params: { cashflows: "array" }, req: ["cashflows"] },
  { name: "cagr", fn: (a) => fw.cagr(a.initial, a.final, a.years), desc: "Compound Annual Growth Rate", params: { initial: "number", final: "number", years: "number" }, req: ["initial", "final", "years"] },
  { name: "salary_breakup", fn: (a) => fw.salaryBreakup(a.ctc, a.metro, a.epfOnFull), desc: "CTC to in-hand (Labour Code compliant, basic≥50%)", params: { ctc: "number", metro: "boolean", epfOnFull: "boolean" }, req: ["ctc"] },
  { name: "esi_contribution", fn: (a) => fw.esiContribution(a.grossMonthly), desc: "ESI calculation (applicable if gross≤₹21K/month)", params: { grossMonthly: "number" }, req: ["grossMonthly"] },
  { name: "compare_tax_regimes", fn: (a) => { const n = fw.incomeTaxSlab(a.income, 'new', a.fy || '2025-26'); const o = fw.incomeTaxSlab(a.income - (a.deductions || 0), 'old', a.fy || '2025-26'); return { fy: a.fy || '2025-26', new_regime: n.totalTax, old_regime: o.totalTax, recommendation: n.totalTax <= o.totalTax ? 'New' : 'Old', savings: Math.abs(n.totalTax - o.totalTax) }; }, desc: "Compare Old vs New tax regime (FY 2025-26)", params: { income: "number", deductions: "number", fy: "string" }, req: ["income"] },
];

const toolList = TOOLS.map(t => ({ name: t.name, description: t.desc, inputSchema: { type: "object", properties: Object.fromEntries(Object.entries(t.params).map(([k, v]) => [k, { type: v, description: k }])), required: t.req } }));

let buf = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", c => {
  buf += c;
  while (true) {
    const i = buf.indexOf("\r\n\r\n");
    if (i === -1) break;
    const m = buf.slice(0, i).match(/Content-Length:\s*(\d+)/);
    if (!m) break;
    const len = +m[1], start = i + 4;
    if (buf.length < start + len) break;
    handle(JSON.parse(buf.slice(start, start + len)));
    buf = buf.slice(start + len);
  }
});

function send(m) { const b = JSON.stringify(m); process.stdout.write(`Content-Length: ${Buffer.byteLength(b)}\r\n\r\n${b}`); }

function handle(msg) {
  const { method, id, params } = msg;
  if (method === "initialize") send({ jsonrpc: "2.0", id, result: { protocolVersion: "2024-11-05", capabilities: { tools: { listChanged: false } }, serverInfo: { name: "finworth", version: "0.7.0" } } });
  else if (method === "notifications/initialized") {}
  else if (method === "tools/list") send({ jsonrpc: "2.0", id, result: { tools: toolList } });
  else if (method === "tools/call") {
    try {
      const t = TOOLS.find(t => t.name === params.name);
      if (!t) throw new Error(`Unknown tool: ${params.name}`);
      const r = t.fn(params.arguments || {});
      send({ jsonrpc: "2.0", id, result: { content: [{ type: "text", text: JSON.stringify(r) }] } });
    } catch (e) { send({ jsonrpc: "2.0", id, result: { content: [{ type: "text", text: `Error: ${e.message}` }], isError: true } }); }
  } else send({ jsonrpc: "2.0", id, result: {} });
}
