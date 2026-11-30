import { REGIONS, TargetStock, regionOf, scoreStock, verdictCounts } from './targets';

const base: TargetStock = {
  symbol: 'X', name: 'X', sector: 'Technologies', country: 'France', zone: 'Europe', indices: ['STOXX600'], currency: 'EUR',
  price: 100, changePct: 0, marketCapEur: 1e10, forwardPE: null, trailingPE: null, priceToBook: null, epsForward: null,
  epsTrailing: null, ma50: null, ma200: null, perf52w: null, high52w: null, low52w: null, rating: null, ratingLabel: null,
  dividendYield: null,
};

describe('Hall of Targets', () => {
  const strong: TargetStock = {
    ...base, price: 120, ma50: 110, ma200: 95, perf52w: 0.4, high52w: 122, low52w: 80, rating: 1.5,
    forwardPE: 11, priceToBook: 1.2, epsForward: 6, epsTrailing: 4.5,
  };
  const weak: TargetStock = {
    ...base, price: 60, ma50: 70, ma200: 90, perf52w: -0.35, high52w: 110, low52w: 58, rating: 3.6,
    forwardPE: 55, priceToBook: 9, epsForward: 1, epsTrailing: 1.5,
  };

  it('classe une valeur solide en achat fort et une valeur faible en vente', () => {
    const a = scoreStock(strong, 'balanced');
    const b = scoreStock(weak, 'balanced');
    expect(a.verdict).toBe('STRONG_BUY');
    expect(b.score).toBeLessThan(-0.5);
    expect(a.pros.length).toBeGreaterThan(0);
    expect(b.cons.length).toBeGreaterThan(0);
  });

  it('ignore les facteurs sans données', () => {
    const s = scoreStock({ ...base, rating: 1.5 }, 'balanced');
    expect(s.factors.trend).toBeNull();
    expect(s.score).toBeCloseTo(1);
  });

  it('pondère selon le profil', () => {
    const mixed: TargetStock = { ...strong, forwardPE: 60, priceToBook: 12 };
    expect(scoreStock(mixed, 'momentum').score).toBeGreaterThan(scoreStock(mixed, 'value').score);
  });

  it('écarte les ratios incohérents (devises mélangées, bénéfice de base quasi nul)', () => {
    const odd = scoreStock({ ...base, forwardPE: 2, trailingPE: 1.5, epsForward: 10, epsTrailing: 1 }, 'balanced');
    expect(odd.factors.valuation).toBeNull();
    expect(odd.epsGrowth).toBeNull();
    expect(odd.factors.growth).toBeNull();
  });

  it('rattache chaque pays européen à une région', () => {
    for (const c of ['France', 'Suisse', 'Suède', 'Grèce', 'Pologne', 'Irlande', 'Belgique']) expect(regionOf(c)).toBeDefined();
    expect(REGIONS[0].zone).toBe('Amérique du Nord');
    expect(verdictCounts([scoreStock(strong, 'balanced')]).STRONG_BUY).toBe(1);
  });
});
