const { describe, it } = require('node:test');
const assert = require('node:assert');
const fw = require('../dist/index.js');

describe('Core', () => {
  it('xirr', () => { const r = fw.xirr([[new Date('2020-01-01'), -100000], [new Date('2021-01-01'), 112000]]); assert.ok(r > 0.11 && r < 0.13); });
  it('cagr', () => { const r = fw.cagr(100000, 200000, 5); assert.ok(r > 0.148 && r < 0.149); });
});

describe('MF', () => {
  it('sip', () => { const r = fw.sipMaturity(10000, 0.12, 10); assert.strictEqual(r.invested, 1200000); assert.ok(r.maturity > r.invested); });
  it('swp', () => { const r = fw.swpProjection(5000000, 30000, 0.08, 10); assert.ok(r.remainingCorpus > 0); });
  it('capital gains', () => { const r = fw.mfCapitalGains(100, 150, 1000, 400); assert.strictEqual(r.gainType, 'LTCG'); });
});

describe('FD', () => { it('maturity', () => { assert.ok(fw.fdMaturity(500000, 0.07, 3).maturity > 500000); }); });
describe('RD', () => { it('maturity', () => { const r = fw.rdMaturity(10000, 0.065, 5); assert.strictEqual(r.invested, 600000); }); });
describe('PPF', () => { it('maturity', () => { const r = fw.ppfMaturity(150000); assert.strictEqual(r.invested, 2250000); }); });
describe('NPS', () => { it('maturity', () => { const r = fw.npsMaturity(5000, 0.10, 30); assert.ok(r.monthlyPension > 0); }); });
describe('EPF', () => { it('maturity', () => { assert.ok(fw.epfMaturity(50000, 0.081, 30).totalCorpus > 0); }); });

describe('EMI', () => {
  it('home loan', () => { const r = fw.emi(5000000, 0.085, 20); assert.ok(r.emi > 0); });
  it('amortization', () => { const s = fw.emiAmortization(5000000, 0.085, 20); assert.strictEqual(s.length, 20); assert.strictEqual(s[19].balance, 0); });
});

describe('Gratuity', () => { it('eligible', () => { assert.ok(fw.gratuity(80000, 10).eligible); }); });
describe('Salary', () => { it('hra', () => { assert.ok(fw.hraExemption(50000, 20000, 25000).exemptAmount > 0); }); });

describe('Planning', () => {
  it('ssy', () => { assert.ok(fw.ssyMaturity(150000).maturity > 2250000); });
  it('lumpsum', () => { assert.ok(fw.lumpsumMaturity(500000, 0.12, 10).maturity > 500000); });
  it('future cost', () => { assert.ok(fw.futureCost(50000, 0.06, 20).futureCost > 50000); });
  it('retirement', () => { assert.ok(fw.retirementCorpus(50000, 30, 60).corpusNeeded > 0); });
});

describe('Tax', () => {
  it('new regime', () => { assert.ok(fw.incomeTaxSlab(1500000, 'new').totalTax > 0); });
  it('rebate', () => { assert.strictEqual(fw.incomeTaxSlab(700000, 'new').totalTax, 0); });
});

describe('Stocks', () => { it('pnl', () => { const r = fw.stockPnl(100, 120, 100); assert.strictEqual(r.grossPnl, 2000); assert.ok(r.netPnl < 2000); }); });
