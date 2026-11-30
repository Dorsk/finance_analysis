import { breakEvenPrice, commission, estimateFees, positionSize } from './fees';
import { computeLedger, tradeStats } from './ledger';
import { DEFAULT_BROKERS, FeeBreakdown, NO_FEES, Order, Transaction } from './models';
import { applyTicks, evaluateOrder } from './orders';
import { atr, ema, rsi, sma } from './indicators';
import { taxYears } from './tax';
import { buildTimeline } from './timeline';

const broker = DEFAULT_BROKERS[0];
let n = 0;
const tx = (p: Partial<Transaction> & Pick<Transaction, 'type' | 'date'>): Transaction => ({
  id: String(++n).padStart(4, '0'), qty: 0, price: 0, amount: 0, fx: 1, fees: NO_FEES, ...p,
});
const fees = (commission: number, ttf = 0): FeeBreakdown => ({ commission, ttf, fx: 0, other: 0 });

describe('frais', () => {
  it('applique le palier correspondant au montant', () => {
    expect(commission(broker.euro, 400)).toBe(1.99);
    expect(commission(broker.euro, 1500)).toBe(3.9);
    expect(commission(broker.euro, 10000)).toBe(19);
  });

  it('ajoute TTF à l’achat mais pas en aller-retour intraday ni à la vente', () => {
    const base = { qty: 10, price: 100, currency: 'EUR', fx: 1, ttf: true, ttfRatePct: 0.4 };
    expect(estimateFees(broker, { ...base, side: 'BUY' }).ttf).toBe(4);
    expect(estimateFees(broker, { ...base, side: 'BUY', intraday: true }).ttf).toBe(0);
    expect(estimateFees(broker, { ...base, side: 'SELL' }).ttf).toBe(0);
  });

  it('applique minimum et frais de change sur une valeur étrangère', () => {
    const f = estimateFees(broker, { side: 'BUY', qty: 10, price: 108, currency: 'USD', fx: 1.08, ttf: false, ttfRatePct: 0.4 });
    expect(f.commission).toBe(9.9); // 0,2 % de 1000 € = 2 € < minimum
    expect(f.fx).toBe(2.5);
  });

  it('calcule un seuil de rentabilité qui couvre les frais de vente', () => {
    const be = breakEvenPrice(broker, 10, 1003.9, 'EUR', 1);
    const net = 10 * be - commission(broker.euro, 10 * be);
    expect(net).toBeGreaterThanOrEqual(1003.9 - 1e-6);
    expect(be).toBeGreaterThan(100.39);
  });

  it('dimensionne la position selon le risque, frais compris', () => {
    const r = positionSize(broker, {
      capitalEur: 10000, cashEur: 10000, riskPct: 1, entry: 50, stop: 48, target: 56,
      currency: 'EUR', fx: 1, ttf: false, ttfRatePct: 0.4, intraday: true,
    });
    expect(r.riskEur).toBeLessThanOrEqual(100);
    expect(r.qty).toBeGreaterThan(40);
    expect(r.qty).toBeLessThan(50);
    expect(r.rr).toBeGreaterThan(2.5);
  });

  it('plafonne la position par les liquidités', () => {
    const r = positionSize(broker, {
      capitalEur: 10000, cashEur: 1000, riskPct: 1, entry: 50, stop: 49.5,
      currency: 'EUR', fx: 1, ttf: false, ttfRatePct: 0.4, intraday: false,
    });
    expect(r.limitedBy).toBe('cash');
    expect(r.positionEur).toBeLessThanOrEqual(1000);
  });
});

describe('comptabilité (PMP)', () => {
  const txs = [
    tx({ type: 'DEPOSIT', date: '2026-01-02T09:00', amount: 10000 }),
    tx({ type: 'BUY', date: '2026-01-05T10:00', symbol: 'MC.PA', qty: 10, price: 100, fees: fees(2, 4) }),
    tx({ type: 'BUY', date: '2026-01-06T10:00', symbol: 'MC.PA', qty: 10, price: 120, fees: fees(4) }),
    tx({ type: 'SELL', date: '2026-01-07T10:00', symbol: 'MC.PA', qty: 5, price: 130, fees: fees(2) }),
    tx({ type: 'SELL', date: '2026-01-08T10:00', symbol: 'MC.PA', qty: 15, price: 100, fees: fees(3) }),
  ];

  it('calcule plus-values au PMP et liquidités', () => {
    const l = computeLedger(txs);
    // PMP = (1000 + 6 + 1200 + 4) / 20 = 110,5
    expect(l.sales[0].costEur).toBeCloseTo(552.5);
    expect(l.sales[0].pnlEur).toBeCloseTo(650 - 2 - 552.5);
    expect(l.sales[1].pnlEur).toBeCloseTo(1500 - 3 - 1657.5);
    expect(l.positions).toHaveLength(0);
    expect(l.cashEur).toBeCloseTo(10000 - 1006 - 1204 + 648 + 1497);
    expect(l.ttfEur).toBe(4);
  });

  it('regroupe les ventes en un trade complet', () => {
    const l = computeLedger(txs);
    expect(l.trips).toHaveLength(1);
    expect(l.trips[0].pnlEur).toBeCloseTo(95.5 - 160.5);
    const s = tradeStats(l.trips);
    expect(s.losses).toBe(1);
    expect(s.profitFactor).toBe(0);
  });

  it('convertit les valeurs en devise au cours du jour', () => {
    const l = computeLedger([
      tx({ type: 'BUY', date: '2026-02-01T16:00', symbol: 'AAPL', qty: 10, price: 200, fx: 1.25, fees: fees(10) }),
      tx({ type: 'SELL', date: '2026-02-02T16:00', symbol: 'AAPL', qty: 10, price: 200, fx: 1.0, fees: fees(10) }),
    ]);
    // Même prix en dollars, mais le dollar s'est apprécié : plus-value de change.
    expect(l.sales[0].pnlEur).toBeCloseTo(2000 - 10 - 1610);
  });

  it('signale une vente sans position', () => {
    const l = computeLedger([tx({ type: 'SELL', date: '2026-01-01T10:00', symbol: 'X', qty: 1, price: 10 })]);
    expect(l.warnings).toHaveLength(1);
  });
});

describe('ordres', () => {
  const base: Order = { id: 'o', symbol: 'X', kind: 'STOP_LOSS', qty: 1, trigger: 95, validity: 'GTC', status: 'ACTIVE', createdAt: '2026-01-01T09:00:00Z' };

  it('déclenche un stop loss sur le plus bas', () => {
    expect(evaluateOrder(base, { price: 96 }).status).toBe('ACTIVE');
    expect(evaluateOrder(base, { price: 96, low: 94.9 }).status).toBe('TRIGGERED');
  });

  it('remonte un stop suiveur sans jamais le baisser', () => {
    let o: Order = { ...base, kind: 'TRAILING_STOP', trailPct: 5, trigger: 95, highWater: 100 };
    o = evaluateOrder(o, { price: 110 });
    expect(o.trigger).toBeCloseTo(104.5);
    o = evaluateOrder(o, { price: 106 });
    expect(o.trigger).toBeCloseTo(104.5);
    expect(o.status).toBe('ACTIVE');
    o = evaluateOrder(o, { price: 104 });
    expect(o.status).toBe('TRIGGERED');
  });

  it('annule l’autre jambe d’un OCO et fait expirer les ordres jour', () => {
    const now = new Date('2026-01-02T10:00:00');
    const orders: Order[] = [
      { ...base, id: 'sl', ocoGroup: 'g', createdAt: now.toISOString() },
      { ...base, id: 'tp', kind: 'TAKE_PROFIT', trigger: 110, ocoGroup: 'g', createdAt: now.toISOString() },
      { ...base, id: 'day', symbol: 'Y', validity: 'DAY', createdAt: '2026-01-01T10:00:00' },
    ];
    const r = applyTicks(orders, { X: { price: 111 } }, now);
    expect(r.triggered.map(o => o.id)).toEqual(['tp']);
    expect(r.orders.find(o => o.id === 'sl')!.status).toBe('CANCELLED');
    expect(r.orders.find(o => o.id === 'day')!.status).toBe('EXPIRED');
  });
});

describe('indicateurs', () => {
  const v = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  it('moyennes', () => {
    expect(sma(v, 3)[2]).toBe(2);
    expect(sma(v, 3)[9]).toBe(9);
    expect(ema(v, 3)[2]).toBe(2);
    expect(ema(v, 3)[3]).toBe(3);
  });
  it('RSI à 100 en tendance strictement haussière', () => {
    expect(rsi(v, 5)[9]).toBe(100);
    expect(rsi(v, 5)[4]).toBeNull();
  });
  it('ATR', () => {
    const c = v.map((x, i) => ({ t: i, o: x, h: x + 1, l: x - 1, c: x, v: 1 }));
    expect(atr(c, 3)[9]).toBeCloseTo(2);
  });
});

describe('historique et fiscalité', () => {
  it('valorise le compte jour par jour', () => {
    const txs = [
      tx({ type: 'DEPOSIT', date: '2026-03-02T09:00', amount: 1000 }),
      tx({ type: 'BUY', date: '2026-03-02T10:00', symbol: 'X', qty: 10, price: 50 }),
    ];
    const tl = buildTimeline(txs, { X: [{ day: '2026-03-02', close: 50 }, { day: '2026-03-03', close: 60 }] }, { X: 'EUR' }, {}, '2026-03-04');
    expect(tl.map(p => p.totalEur)).toEqual([1000, 1100, 1100]);
    expect(tl[2].gainEur).toBe(100);
  });

  it('reporte les moins-values sur l’année suivante', () => {
    const txs = [
      tx({ type: 'BUY', date: '2025-01-02T10:00', symbol: 'A', qty: 10, price: 100 }),
      tx({ type: 'SELL', date: '2025-06-02T10:00', symbol: 'A', qty: 10, price: 80 }),
      tx({ type: 'BUY', date: '2026-01-02T10:00', symbol: 'B', qty: 10, price: 100 }),
      tx({ type: 'SELL', date: '2026-06-02T10:00', symbol: 'B', qty: 10, price: 150 }),
    ];
    const years = taxYears(computeLedger(txs), txs, 30);
    expect(years[0].carryForwardEur).toBe(200);
    expect(years[0].taxEur).toBe(0);
    expect(years[1].carryUsedEur).toBe(200);
    expect(years[1].taxableGainsEur).toBe(300);
    expect(years[1].taxEur).toBeCloseTo(90);
  });
});
