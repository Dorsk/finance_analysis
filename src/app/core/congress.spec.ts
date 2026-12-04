import { describe, expect, it } from 'vitest';
import { CongressTrade, congressPillar, statsOf, tradeWeight } from './congress';
import { Pillar, synthesize } from './analysis';

const NOW = Date.parse('2026-12-01T12:00:00Z');
const t = (member: string, side: CongressTrade['side'], tx = '2026-11-20', min = 1001, max = 15000, extra: Partial<CongressTrade> = {}): CongressTrade => ({
  member, chamber: 'house', party: 'D', state: 'CA', tx, filed: '2026-11-28', delay: 8, late: false, ticker: 'NVDA',
  asset: 'NVIDIA', security: 'stock', side, partial: false, min, max, url: null, ...extra,
});

describe('Congrès américain', () => {
  it('pondère par montant et fraîcheur', () => {
    expect(tradeWeight(t('A', 'buy', '2026-11-30', 1_000_001, 5_000_000), NOW)).toBeGreaterThan(tradeWeight(t('A', 'buy', '2026-11-30'), NOW));
    expect(tradeWeight(t('A', 'buy', '2026-09-15'), NOW)).toBeLessThan(tradeWeight(t('A', 'buy', '2026-11-30'), NOW));
  });

  it('note positive avec plusieurs élus acheteurs, réduite avec un seul', () => {
    const many = statsOf([t('A', 'buy'), t('B', 'buy'), t('C', 'buy'), t('D', 'buy')], NOW);
    const one = statsOf([t('A', 'buy')], NOW);
    expect(many.score!).toBeCloseTo(4 / 6, 5);
    expect(one.score!).toBeCloseTo(1 / 3, 5);
    expect(many.buyers).toBe(4);
  });

  it('compte les ventes pour moitié et ignore options et opérations non précisées', () => {
    const s = statsOf([t('A', 'sell'), t('B', 'sell'), t('C', 'other'), t('D', 'buy', undefined, undefined, undefined, { security: 'call_option' })], NOW);
    expect(s.sells).toBe(2);
    expect(s.buys).toBe(0);
    expect(s.score!).toBeCloseTo(-0.5 * (2 / 4), 5);
  });

  it('pilier facultatif : sans opération récente, il ne réduit pas la couverture', () => {
    const empty = congressPillar([t('A', 'buy', '2026-01-10')], NOW);
    expect(empty.score).toBeNull();
    const base: Pillar = { id: 'technical', label: 'T', score: 0.4, signals: [] };
    const syn = synthesize([base, empty], 'swing')!;
    expect(syn.coverage).toBe(1);
    const active = congressPillar([t('A', 'buy'), t('B', 'buy')], NOW);
    expect(active.score!).toBeGreaterThan(0);
    expect(active.signals.some(x => x.group === 'Dernières opérations')).toBe(true);
  });
});
