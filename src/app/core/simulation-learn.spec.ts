import { describe, expect, it } from 'vitest';
import { DailyAnalysis, DailyRow, Series, forward, learn, spearman, stat, suggestions } from './simulation-learn';

const row = (s: string, sc: number, extra: Partial<DailyRow> = {}): DailyRow => ({
  s, z: 'us', d: '2026-01-02', c: 100, sc, cf: 'Élevée', v: 'BUY', cov: 1, p: { technical: sc }, q: sc, f: {}, trap: null, ...extra,
});

describe('simulation-learn', () => {
  it('corrélation de rang', () => {
    expect(spearman([1, 2, 3, 4], [10, 20, 30, 40])).toBeCloseTo(1);
    expect(spearman([1, 2, 3, 4], [40, 30, 20, 10])).toBeCloseTo(-1);
    expect(spearman([1, 1, 1], [1, 2, 3])).toBeNull();
  });

  it('performance après h séances, null si pas encore connue', () => {
    const s: Series = { days: ['2026-01-02', '2026-01-05', '2026-01-06'], closes: [100, 110, 121] };
    expect(forward(s, '2026-01-02', 1)).toBeCloseTo(0.1);
    expect(forward(s, '2026-01-02', 2)).toBeCloseTo(0.21);
    expect(forward(s, '2026-01-05', 2)).toBeNull();
    expect(forward(s, '2025-12-31', 1)).toBeNull();
  });

  it('statistiques', () => {
    const x = stat([0.1, 0.2, -0.1, 0.2]);
    expect(x.n).toBe(4);
    expect(x.mean).toBeCloseTo(0.1);
    expect(x.hit).toBe(0.75);
    expect(stat([]).mean).toBeNull();
  });

  it('une note qui prédit la hausse donne une corrélation positive et un top 10 gagnant', () => {
    // 30 actions : la performance suivante suit la note.
    const rows = Array.from({ length: 30 }, (_, i) => row(`S${i}`, -0.5 + i / 30, i === 3 ? { trap: 'actualité négative' } : {}));
    const photo: DailyAnalysis = {
      date: '2026-01-02', session: '2026-01-02', horizon: 'swing', context: { us: 0, eu: 0 }, vix: 15,
      top: { us: ['S29', 'S28'], eu: [] }, rows,
    };
    const series = new Map<string, Series>(rows.map((r, i) => [r.s, {
      days: ['2026-01-02', ...Array.from({ length: 60 }, (_, k) => `2026-02-${String(k + 1).padStart(2, '0')}`)],
      closes: [100, ...Array.from({ length: 60 }, () => 100 + i)],
    }]));
    const l = learn([photo], series, [{ date: '2026-01-02', session: '2026-01-02', symbol: 'S0', zone: 'us', action: 'sell', reason: 'x', score: -0.5, day: -0.08, week: null, sinceBuy: -0.1, price: 100 }]);
    const h1 = l.horizons.find(h => h.h === 1)!;
    expect(h1.sessions).toBe(1);
    expect(h1.ic.find(x => x.id === 'score')!.ic.mean).toBeCloseTo(1);
    expect(h1.quintiles[4].mean!).toBeGreaterThan(h1.quintiles[0].mean!);
    expect(h1.groups.find(g => g.id === 'top')!.excess.mean!).toBeGreaterThan(0);
    expect(h1.groups.find(g => g.id === 'trap')!.excess.n).toBe(1);
    expect(l.signals[0].sold.n).toBe(1);
    // Une seule séance : pas assez de recul pour conclure.
    expect(suggestions(l)[0]).toContain('Pas encore assez de recul');
  });
});
