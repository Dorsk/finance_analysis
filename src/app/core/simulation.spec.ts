import { describe, expect, it } from 'vitest';
import { SimPoint, atr, maxDrawdown, periodGain, sellDecision, sellDecisionV2 } from './simulation';

const keep = { score: 0.5, confidence: 'Élevée', trap: null, day: 0, week: 0, sinceBuy: 0 };

describe('Simulation : règle de vente', () => {
  it('vend les ventes confirmées et les pièges', () => {
    expect(sellDecision({ ...keep, score: -0.3 }).sell).toContain('Vente confirmée');
    expect(sellDecision({ ...keep, score: -0.3, confidence: 'Faible' }).sell).toBeNull();
    expect(sellDecision({ ...keep, trap: 'actualité négative' }).sell).toBe('Piège potentiel : actualité négative');
  });

  it('chute violente : vend si la note n’est plus à l’achat, conserve sinon', () => {
    expect(sellDecision({ ...keep, score: 0.05, day: -0.09 }).sell).toContain('Chute violente');
    const kept = sellDecision({ ...keep, score: 0.4, week: -0.13 });
    expect(kept.sell).toBeNull();
    expect(kept.watch).toContain('conservée');
    expect(sellDecision({ ...keep, score: 0.05, sinceBuy: -0.16 }).sell).toContain('depuis l\'achat');
    expect(sellDecision({ ...keep, score: 0.05 }).sell).toBeNull();
  });

  it('conserve sans analyse du jour', () => {
    expect(sellDecision({ ...keep, score: null, confidence: null }).watch).toContain('analyse indisponible');
  });
});

describe('Simulation : plus-value par période', () => {
  const p = (date: string, investedEur: number, gainEur: number): SimPoint => ({ date, investedEur, valueEur: investedEur + gainEur, realizedEur: 0, gainEur });
  const h = [p('2026-01-02', 100, 0), p('2026-01-30', 100, 5), p('2026-02-02', 200, 8), p('2026-03-02', 200, 20)];

  it('séance précédente et mois glissant', () => {
    expect(periodGain(h, 1)).toEqual({ from: '2026-02-02', partial: false, gainEur: 12, pct: 12 / 200 });
    const m = periodGain(h, 30)!;
    expect(m.from).toBe('2026-01-30');
    expect(m.gainEur).toBe(15);
    expect(m.pct).toBeCloseTo(15 / 200);
  });

  it('fenêtre plus longue que la simulation : depuis le début', () => {
    const y = periodGain(h, 365)!;
    expect(y.partial).toBe(true);
    expect(y.from).toBe('2026-01-02');
    expect(y.gainEur).toBe(20);
  });
});

describe('nouvelles règles de vente (V2)', () => {
  // Action à 100, volatilité 2 par séance, achetée à 100 avec une note de 0,5 (75/100).
  const base = {
    today: '2026-03-02', score: 0.5, confidence: 'Élevée', trap: null, buyScore: 0.5, price: 100, buyPrice: 100, atr: 2, high: 100,
    day: 0, indexDay: 0, newsBad: false, held: 5, inTop: true, relPerf: 0,
  };

  it('conserve une ligne sans signal', () => {
    expect(sellDecisionV2(base)).toEqual({ sell: null, watch: null, flags: {} });
  });

  it('stop catastrophe : toujours vendue', () => {
    expect(sellDecisionV2({ ...base, price: 74, high: 100 }).sell).toContain('Stop catastrophe');
    expect(sellDecisionV2({ ...base, price: 91.9 }).sell).toContain('Stop catastrophe'); // 4 × 2 sous 100
  });

  it('stop suiveur : protège un gain', () => {
    // Monté à 120, retombé à 113 : 7 sous le plus haut ≥ 3 × 2.
    expect(sellDecisionV2({ ...base, price: 113, high: 120 }).sell).toContain('Stop suiveur');
    expect(sellDecisionV2({ ...base, price: 115, high: 120 }).sell).toBeNull();
    // Jamais monté d'une volatilité : pas de stop suiveur.
    expect(sellDecisionV2({ ...base, price: 97.5, high: 101 }).sell).toBeNull();
  });

  it('stop initial : vendue si la note ne tient plus, sinon alerte', () => {
    expect(sellDecisionV2({ ...base, price: 94.5, score: 0.1 }).sell).toContain('Stop initial');
    const keep = sellDecisionV2({ ...base, price: 94.5 });
    expect(keep.sell).toBeNull();
    expect(keep.watch).toContain('stop initial');
  });

  it('chute brutale : vendue avec mauvaise nouvelle, revue le lendemain sinon', () => {
    const drop = { ...base, price: 97, high: 101, day: -0.07, indexDay: -0.01 };
    expect(sellDecisionV2({ ...drop, newsBad: true }).sell).toContain('Chute brutale');
    const first = sellDecisionV2(drop);
    expect(first.sell).toBeNull();
    expect(first.flags.shock).toEqual({ date: '2026-03-02', price: 97, score: 0.5 });
    // Séance suivante : pas de rebond et note en baisse → vendue ; rebond → conservée.
    const next = { ...base, today: '2026-03-03', price: 96.5, high: 101, flags: first.flags };
    expect(sellDecisionV2({ ...next, score: 0.3 }).sell).toContain('Pas de rebond');
    expect(sellDecisionV2({ ...next, price: 99 }).sell).toBeNull();
    // Chute alignée sur le marché : pas une chute propre à l'action.
    expect(sellDecisionV2({ ...drop, indexDay: -0.05 }).flags.shock).toBeUndefined();
  });

  it('dégradation de l\'analyse confirmée sur deux passages', () => {
    const bad = { ...base, score: -0.3 };
    const first = sellDecisionV2(bad);
    expect(first.sell).toBeNull();
    expect(first.watch).toContain('à confirmer');
    // Relance le même jour : toujours en attente.
    expect(sellDecisionV2({ ...bad, flags: first.flags }).sell).toBeNull();
    expect(sellDecisionV2({ ...bad, today: '2026-03-03', flags: first.flags }).sell).toContain('confirmé sur 2 passages');
    // Note en forte baisse : 75 → 45/100.
    expect(sellDecisionV2({ ...base, score: -0.1, confidence: 'Faible' }).watch).toContain('note en forte baisse');
    // Le signal disparaît : le drapeau aussi.
    expect(sellDecisionV2({ ...base, today: '2026-03-03', flags: first.flags }).flags).toEqual({});
  });

  it('stop temps', () => {
    expect(sellDecisionV2({ ...base, held: 40, inTop: false, relPerf: -0.02 }).sell).toContain('Stop temps');
    expect(sellDecisionV2({ ...base, held: 40, inTop: true, relPerf: -0.02 }).sell).toBeNull();
    expect(sellDecisionV2({ ...base, held: 40, inTop: false, relPerf: 0.01 }).sell).toBeNull();
  });

  it('volatilité et pire recul', () => {
    const c = Array.from({ length: 16 }, (_, i) => ({ h: 102, l: 98, c: 100 + (i % 2) }));
    expect(atr(c)).toBeCloseTo(4);
    expect(atr(c.slice(0, 5))).toBeNull();
    const h = [10, 30, 5, 20, -10].map((g, i) => ({ date: `d${i}`, investedEur: 100, valueEur: 100 + g, realizedEur: 0, gainEur: g }));
    expect(maxDrawdown(h)).toBe(-40);
  });
});
