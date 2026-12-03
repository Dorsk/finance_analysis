import { Pillar } from './analysis';
import { Scored } from './targets';
import { DeepEntry, deepOf, earningsWithin, quickScore, regimeOf, toCsv, trapReason, bestReason } from './targets-v2';

const scored = (score: number, factors: Scored['factors']): Scored => ({ score, factors } as Scored);
const pillar = (id: Pillar['id'], score: number | null, signals: Pillar['signals'] = []): Pillar => ({ id, label: id, score, signals });

describe('Hall of Targets v2 : note rapide', () => {
  it('décale la note selon le contexte de la zone', () => {
    const s = scored(0.4, { trend: 0.5, analysts: 0.4, valuation: 0.3, growth: 0.4 });
    expect(quickScore(s, null).score).toBeCloseTo(0.4);
    expect(quickScore(s, -1).score).toBeCloseTo(0.4 * 0.85 - 0.15);
    expect(quickScore(s, 1).score).toBeGreaterThan(0.4);
  });

  it('retire le « fort » quand les facteurs divergent ou manquent', () => {
    const divergent = scored(0.6, { trend: 1, analysts: 1, valuation: -0.5, growth: -0.5 });
    expect(quickScore(divergent, null)).toMatchObject({ verdict: 'BUY', capped: 'facteurs divergents' });
    const sparse = scored(0.8, { trend: 1, analysts: 0.6, valuation: null, growth: null });
    expect(quickScore(sparse, null)).toMatchObject({ verdict: 'BUY', capped: 'trop peu de facteurs connus' });
    const solid = scored(0.7, { trend: 1, analysts: 0.8, valuation: 0.5, growth: 0.5 });
    expect(quickScore(solid, null)).toMatchObject({ verdict: 'STRONG_BUY', capped: null });
  });

  it('qualifie le climat de marché', () => {
    expect(regimeOf(0.5).label).toBe('Porteur');
    expect(regimeOf(0).label).toBe('Neutre');
    expect(regimeOf(-0.6).label).toBe('Tempête');
    expect(regimeOf(null).label).toBe('Inconnu');
  });
});

describe('Hall of Targets v2 : analyse complète', () => {
  const entry: DeepEntry = {
    symbol: 'X', status: 'done', nextEarnings: null,
    pillars: [
      pillar('technical', 0.6), pillar('trend', 0.7), pillar('fundamentals', 0.4, [{ name: 'Marge nette', value: '25 %', score: 1, group: 'Rentabilité' }]),
      pillar('consensus', 0.5), pillar('revisions', -0.6, [{ name: 'Révisions du BPA sur 30 j', value: '1 ↑ · 9 ↓', score: -0.8 }]),
      pillar('news', -0.4), pillar('macro', 0.2),
    ],
  };

  it('synthétise les piliers et extrait les arguments', () => {
    const d = deepOf(entry, 'swing')!;
    expect(d.pillars.revisions).toBe(-0.6);
    expect(d.pros[0]).toContain('Marge nette');
    expect(d.cons[0]).toContain('Révisions du BPA');
    expect(deepOf({ symbol: 'X', status: 'running' }, 'swing')).toBeNull();
  });

  it('repère les pièges potentiels', () => {
    const d = deepOf(entry, 'swing')!;
    expect(trapReason(0.5, d)).toBe('actualité et révisions négatives');
    expect(trapReason(0.1, d)).toBeNull();
    // Sans actualité ni révisions négatives : piège si la note complète est bien plus basse.
    const calm = { ...d, pillars: { ...d.pillars, news: 0.2, revisions: 0.1 } };
    expect(trapReason(calm.synthesis.score + 0.35, calm)).toBe('analyse complète bien moins bonne');
    expect(trapReason(calm.synthesis.score + 0.1, calm)).toBeNull();
  });

  it('repère les meilleurs potentiels', () => {
    const d = deepOf(entry, 'swing')!;
    const good = (score: number, news: number | null, revisions: number | null, confidence: 'Élevée' | 'Moyenne' | 'Faible' = 'Élevée') =>
      ({ ...d, synthesis: { ...d.synthesis, score, confidence }, pillars: { ...d.pillars, news, revisions } });
    expect(bestReason(0.3, good(0.5, 0.3, 0.3))).toBe('actualité et révisions positives');
    expect(bestReason(0.3, good(0.5, 0, 0.2))).toBe('prévisions revues à la hausse');
    expect(bestReason(0, good(0.4, 0, 0))).toBe('analyse complète bien meilleure');
    expect(bestReason(0.3, good(0.4, 0, 0))).toBe('confirmé par l’analyse complète');
    // Pas de meilleur potentiel avec une note faible, une confiance faible ou une actualité négative.
    expect(bestReason(0.3, good(0.1, 0.3, 0.3))).toBeNull();
    expect(bestReason(0.3, good(0.5, 0.3, 0.3, 'Faible'))).toBeNull();
    expect(bestReason(0.3, good(0.5, -0.2, 0.3))).toBeNull();
    expect(bestReason(0.3, null)).toBeNull();
  });

  it('signale les résultats proches', () => {
    const now = Date.UTC(2026, 11, 1);
    expect(earningsWithin(now / 1000 + 3 * 86400, 10, now)).toBe(3);
    expect(earningsWithin(now / 1000 + 30 * 86400, 10, now)).toBeNull();
    expect(earningsWithin(null)).toBeNull();
  });

  it('exporte un CSV lisible par Excel', () => {
    const csv = toCsv([{
      symbol: 'MC.PA', name: 'LVMH', country: 'France', sector: 'Luxe', price: 398, currency: 'EUR', priceEur: 398,
      quick: quickScore(scored(0.3, { trend: 0.5, analysts: 0.3, valuation: 0, growth: 0.2 }), null), deep: deepOf(entry, 'swing'),
      final: 0.2, nextEarnings: null,
    }]);
    const [head, line] = csv.replace('﻿', '').split('\n');
    expect(head.split(';')[0]).toBe('symbole');
    expect(line).toContain('"MC.PA"');
    expect(line).toContain('398,00');
  });
});
