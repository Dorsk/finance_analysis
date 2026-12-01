import { CompoundParams, MonthlyPrice, compound, dca, exitTax, toMonthly } from './tools';

const base: CompoundParams = {
  initial: 1000, monthly: 0, ratePct: 7, years: 10, feesPct: 0, raisePct: 0, inflationPct: 0, envelope: 'NONE', pfuPct: 31.4,
  crash: { enabled: false, every: 5, dropPct: 20 },
};

describe('intérêts composés', () => {
  it('capitalise exactement au taux annuel', () => {
    expect(compound(base).gross).toBeCloseTo(1000 * Math.pow(1.07, 10), 6);
  });

  it('cumule les versements mensuels et les hausses', () => {
    const r = compound({ ...base, initial: 0, monthly: 100, ratePct: 0, years: 2, raisePct: 10 });
    expect(r.contributed).toBeCloseTo(1200 + 1320);
    expect(r.gross).toBeCloseTo(2520);
  });

  it('déduit frais, krachs et inflation', () => {
    const fees = compound({ ...base, feesPct: 1 });
    expect(fees.gross).toBeCloseTo(1000 * Math.pow(1.07 * 0.99, 10), 4);
    const crash = compound({ ...base, years: 5, crash: { enabled: true, every: 5, dropPct: 20 } });
    expect(crash.years[4].crash).toBe(true);
    expect(crash.gross).toBeCloseTo(1000 * Math.pow(1.07, 4) * 0.8, 4);
    expect(compound({ ...base, inflationPct: 2 }).netReal).toBeCloseTo(1000 * Math.pow(1.07 / 1.02, 10), 4);
  });

  it('applique la fiscalité de chaque enveloppe', () => {
    expect(exitTax(10000, 'CTO', 31.4).tax).toBeCloseTo(3140);
    expect(exitTax(10000, 'PEA', 31.4).tax).toBeCloseTo(1860);
    // Assurance-vie : 17,2 % + 7,5 % au-delà de 4 600 €.
    expect(exitTax(10000, 'AV', 31.4).tax).toBeCloseTo(1720 + 405);
    expect(exitTax(-500, 'CTO', 31.4).tax).toBe(0);
  });
});

describe('DCA sur historique', () => {
  const prices: MonthlyPrice[] = [
    { month: '2020-01', price: 100 }, { month: '2020-02', price: 50 }, { month: '2020-03', price: 100 }, { month: '2020-04', price: 200 },
  ];
  const p = { start: '2020-01', end: '2020-12', initial: 0, amount: 100, frequency: 'monthly' as const, buyFeePct: 0, terPct: 0 };

  it('achète plus de parts quand le cours baisse', () => {
    const r = dca(prices, p)!;
    // 1 + 2 + 1 + 0,5 parts à 200.
    expect(r.invested).toBe(400);
    expect(r.value).toBeCloseTo(900);
    expect(r.avgCost).toBeCloseTo(400 / 4.5);
    expect(r.maxDrawdown).toBeCloseTo(-0.5);
    expect(r.worstLoss).toEqual({ amount: -50, month: '2020-02' });
    expect(r.purchases).toBe(4);
  });

  it('compare avec un investissement en une fois', () => {
    const r = dca(prices, p)!;
    expect(r.lumpSum.value).toBeCloseTo(800);
  });

  it('respecte la fréquence et le capital de départ', () => {
    const r = dca(prices, { ...p, initial: 1000, frequency: 'quarterly' })!;
    expect(r.invested).toBe(1000 + 200);
    expect(dca(prices, { ...p, start: '2030-01' })).toBeNull();
  });

  it('convertit les cours en euros', () => {
    const fx = new Map([['2020-02', 2]]);
    const m = toMonthly([{ t: Date.UTC(2020, 0, 31) / 1000, c: 100 }, { t: Date.UTC(2020, 1, 28) / 1000, c: 100 }], fx);
    expect(m.map(x => x.price)).toEqual([50, 50]);
  });
});
