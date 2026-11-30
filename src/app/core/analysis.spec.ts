import { Fundamentals, consensusPillar, fundamentalsPillar, riskProfile, synthesize, technicalPillar, trendPillar, verdictOf } from './analysis';
import { Candle } from './indicators';

/** Série synthétique : tendance + bruit déterministe. */
function series(n: number, drift: number, start = 100): Candle[] {
  const out: Candle[] = [];
  let p = start;
  for (let i = 0; i < n; i++) {
    const o = p;
    p = p * (1 + drift + 0.004 * Math.sin(i * 1.7));
    out.push({ t: i * 86400, o, h: Math.max(o, p) * 1.003, l: Math.min(o, p) * 0.997, c: p, v: 1000 + (i % 7) * 100 });
  }
  return out;
}

const fund = (p: Partial<Fundamentals>): Fundamentals => ({
  type: 'EQUITY', sector: null, industry: null, country: null, marketCap: null, trailingPE: null, forwardPE: null, peg: null,
  priceToBook: null, dividendYield: null, payoutRatio: null, beta: null, revenueGrowth: null, earningsGrowth: null, profitMargin: null,
  operatingMargin: null, roe: null, debtToEquity: null, currentRatio: null, freeCashflow: null, analysts: null, recommendationMean: null,
  recommendationKey: null, targetMean: null, targetLow: null, targetHigh: null, recommendations: null, expenseRatio: null,
  totalAssets: null, fundFamily: null, category: null, ytdReturn: null, threeYearReturn: null, fiveYearReturn: null, ...p,
});

describe('analyse', () => {
  it('applique les seuils de verdict', () => {
    expect(verdictOf(0.6)).toBe('STRONG_BUY');
    expect(verdictOf(0.3)).toBe('BUY');
    expect(verdictOf(0.05)).toBe('NEUTRAL');
    expect(verdictOf(-0.1)).toBe('NEUTRAL');
    expect(verdictOf(-0.3)).toBe('SELL');
    expect(verdictOf(-0.8)).toBe('STRONG_SELL');
  });

  it('note positivement une tendance haussière et négativement une baissière', () => {
    const up = technicalPillar(series(300, 0.003));
    const down = technicalPillar(series(300, -0.003));
    expect(up.score!).toBeGreaterThan(0.3);
    expect(down.score!).toBeLessThan(-0.3);
    expect(up.signals.filter(s => s.group === 'Moyennes mobiles').length).toBeGreaterThanOrEqual(14);
    expect(up.signals.filter(s => s.group === 'Oscillateurs').length).toBe(11);
    expect(trendPillar(series(300, 0.002)).score!).toBeGreaterThan(0.5);
    expect(trendPillar(series(300, -0.002)).score!).toBeLessThan(-0.5);
  });

  it('note les fondamentaux et le consensus', () => {
    const good = fundamentalsPillar(fund({ forwardPE: 11, revenueGrowth: 0.2, earningsGrowth: 0.25, profitMargin: 0.25, roe: 0.3, debtToEquity: 30, freeCashflow: 1 }));
    const bad = fundamentalsPillar(fund({ forwardPE: -5, revenueGrowth: -0.2, profitMargin: -0.1, roe: -0.05, debtToEquity: 400, freeCashflow: -1 }));
    expect(good.score!).toBeGreaterThan(0.7);
    expect(bad.score!).toBeLessThan(-0.7);
    expect(consensusPillar(fund({ analysts: 20, recommendationMean: 1.8, targetMean: 120 }), 100).score!).toBeGreaterThan(0.7);
    expect(consensusPillar(fund({ analysts: 2, recommendationMean: 1 }), 100).score).toBeNull();
  });

  it('renormalise les poids sur les piliers disponibles', () => {
    const s = synthesize(
      [
        { id: 'technical', label: '', score: 1, signals: [] },
        { id: 'trend', label: '', score: 1, signals: [] },
        { id: 'fundamentals', label: '', score: null, signals: [] },
      ],
      'long',
    )!;
    expect(s.score).toBeCloseTo(1);
    expect(s.weights.technical! + s.weights.trend!).toBeCloseTo(1);
    expect(s.agreement).toEqual({ with: 2, total: 2 });
  });

  it('mesure la volatilité', () => {
    const r = riskProfile(series(300, 0.001));
    expect(r.volatility!).toBeGreaterThan(0);
    expect(r.level).not.toBeNull();
  });
});
