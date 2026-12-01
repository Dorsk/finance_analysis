import { credibility, scoreHeadline, summarize } from './sentiment';
import { Pillar, breadthOf, macroPillar, revisionsPillar, synthesize } from './analysis';
import { Candle } from './indicators';

describe('sentiment des titres', () => {
  it('reconnaît les titres positifs et négatifs en anglais et en français', () => {
    expect(scoreHeadline('Apple beats estimates and raises guidance').score).toBeGreaterThan(0.6);
    expect(scoreHeadline('Nvidia shares plunge after profit warning').score).toBeLessThan(-0.6);
    expect(scoreHeadline('LVMH relève ses objectifs, le titre s’envole').score).toBeGreaterThan(0.6);
    expect(scoreHeadline('Kering chute après un avertissement sur résultats').score).toBeLessThan(-0.6);
    expect(Math.abs(scoreHeadline('LVMH : déclaration des transactions sur actions propres').score)).toBeLessThan(0.05);
  });

  it('ne compte pas deux fois les mots d’une expression', () => {
    // « hausse des taux » est négatif pour les marchés, même s'il contient « hausse ».
    expect(scoreHeadline('La BCE annonce une hausse des taux').score).toBeLessThan(0);
    expect(scoreHeadline('La Fed prépare une baisse des taux').score).toBeGreaterThan(0);
  });

  it('distingue les mots entiers (war ≠ Warner, miss ≠ mission)', () => {
    expect(scoreHeadline('Warner Bros mission update').score).toBe(0);
    expect(scoreHeadline('Markets fall as war fears grow').score).toBeLessThan(-0.5);
  });

  it('atténue et inverse une négation', () => {
    expect(scoreHeadline('Company does not expect a recession').score).toBeGreaterThan(0);
  });

  it('agrège en pondérant la fraîcheur et exige assez de titres', () => {
    const now = 1_800_000_000;
    const recent = { title: 'Stock soars on record profit', time: now - 3600 };
    const old = { title: 'Stock plunges on fraud probe', time: now - 10 * 86400 };
    const neutral = { title: 'Company to present at conference', time: now - 3600 };
    expect(summarize([recent, old], 48, now).score).toBeNull();
    const s = summarize([recent, recent, old, old, neutral].map((x, i) => ({ ...x, title: `${x.title} ${i}` })), 48, now);
    expect(s.score!).toBeGreaterThan(0.3);
    expect(s.positive).toBe(2);
    expect(s.negative).toBe(2);
  });
});

describe('garde-fous du sentiment (pas d’emballement)', () => {
  const now = 1_800_000_000;
  const ctx = { names: ['Apple'], symbol: 'AAPL' };
  const h = (title: string, extra: object = {}) => ({ title, time: now - 3600, ...extra });

  it('donne un poids moitié aux communiqués, et un quart s’ils ne citent la société qu’au passage', () => {
    expect(credibility(h('Apple Reports Record Quarterly Revenue', { kind: 'pr' }), ctx).weight).toBe(0.5);
    expect(credibility(h('Global Content Filtering Market Report 2026 | Capitalize on $6.5B as Apple, Google and Meta Accelerate', { kind: 'pr' }), ctx).weight).toBe(0.25);
    expect(credibility(h('Apple shares jump after earnings'), ctx).weight).toBe(1);
  });

  it('minore les accroches et les titres qui ne citent pas la société', () => {
    expect(credibility(h('3 Nasdaq Stocks That Performed Exceptionally Well During the Last Market Crash')).flags).toContain('opinion / accroche');
    expect(credibility(h('Should You Buy Apple Stock Now?'), ctx).weight).toBe(0.5);
    expect(credibility(h('Tech stocks slide as yields rise'), ctx).flags).toContain('ne cite pas la société');
    expect(credibility(h('Newsmax teams up with Apple’s Siri to expand news reach'), ctx).weight).toBe(1);
    expect(credibility(h('L’Oréal relève ses objectifs'), { names: ['L’Oréal'], symbol: 'OR.PA' }).weight).toBe(1);
    expect(credibility(h('Coca-Cola beats estimates'), { names: ['Coca-Cola'], symbol: 'KO' }).weight).toBe(1);
    expect(credibility(h('LVMH : faut-il acheter le titre ?'), { names: ['LVMH'], symbol: 'MC.PA' }).weight).toBe(0.5);
  });

  it('un flot de communiqués positifs pèse moins que la même quantité d’articles de presse', () => {
    const pr = Array.from({ length: 6 }, (_, i) => h(`Apple announces record growth ${i}`, { kind: 'pr' }));
    const press = Array.from({ length: 6 }, (_, i) => h(`Apple shares plunge on weak demand ${i}`));
    const s = summarize([...pr, ...press], 48, now, 3, ctx);
    expect(s.score!).toBeLessThan(0);
    expect(s.pressReleases).toBe(6);
  });

  it('ramène la note vers 0 quand les preuves sont minces', () => {
    const few = summarize([h('Apple soars'), h('Apple surges'), h('Apple jumps')], 48, now, 3, ctx);
    const many = summarize(Array.from({ length: 20 }, (_, i) => h(`Apple soars ${i}`)), 48, now, 3, ctx);
    expect(few.raw!).toBeCloseTo(many.raw!, 1);
    expect(few.score!).toBeLessThan(many.score! * 0.7);
    expect(few.confidence).toBeCloseTo(0.5);
  });
});

describe('dynamique et contexte', () => {
  const base = { epsRevisions: { up30: 12, down30: 2, drift0y: 0.03, drift1y: 0.04 }, gradeChanges: { up: 3, down: 0, ptRaised: 6, ptLowered: 1 },
    recoTrend: { now: 1.9, before: 2.3, months: 3 }, surprises: [0.06, 0.04, 0.05, 0.02], insiders: { buys: 1, sells: 6 }, shortFloat: 0.01 };

  it('note positivement des révisions à la hausse', () => {
    const p = revisionsPillar(base as never);
    expect(p.score!).toBeGreaterThan(0.5);
    // Les ventes des dirigeants ne pèsent que partiellement.
    expect(p.signals.find(s => s.name.startsWith('Dirigeants'))!.score).toBeGreaterThan(-0.5);
  });

  it('pénalise un marché en panique', () => {
    const vix: Candle[] = Array.from({ length: 40 }, (_, i) => ({ t: i, o: 20, h: 20, l: 20, c: i < 30 ? 20 : 38, v: 0 }));
    const bench: Candle[] = Array.from({ length: 250 }, (_, i) => ({ t: i, o: 0, h: 0, l: 0, c: 100 - i * 0.1, v: 0 }));
    expect(macroPillar(vix, bench, 'S&P 500', null).score!).toBeLessThan(-0.5);
  });

  it('gradue l’écart aux moyennes mobiles au lieu du tout ou rien', () => {
    // Indice stable à 100 pendant 250 jours puis +0,6 % : à peine au-dessus de sa MM 200.
    const flat: Candle[] = Array.from({ length: 251 }, (_, i) => ({ t: i, o: 100, h: 100, l: 100, c: i === 250 ? 100.6 : 100, v: 0 }));
    const ma200 = macroPillar([], flat, 'X', null).signals.find(s => s.name.includes('MM 200'))!;
    expect(ma200.score).toBeGreaterThan(0);
    expect(ma200.score).toBeLessThan(0.2);
  });

  it('mesure la participation et donne le même poids à chaque famille', () => {
    const stocks = Array.from({ length: 40 }, (_, i) => ({ price: 100, ma50: i < 30 ? 90 : 110, ma200: i < 10 ? 90 : 110 }));
    const b = breadthOf(stocks)!;
    expect(b.above200).toBeCloseTo(0.25);
    expect(b.above50).toBeCloseTo(0.75);
    const p = macroPillar([], [], 'X', null, b);
    expect(p.signals.filter(s => s.group === 'Participation').map(s => s.score)).toEqual([-1, 1]);
    expect(p.score).toBeCloseTo(0);
    expect(breadthOf(stocks.slice(0, 5))).toBeNull();
  });
});

describe('garde-fous de la synthèse', () => {
  const pillar = (id: Pillar['id'], score: number | null): Pillar => ({ id, label: id, score, signals: [] });

  it('ramène un achat fort contesté à un achat simple', () => {
    const s = synthesize([pillar('technical', 1), pillar('trend', 1), pillar('news', -0.8), pillar('macro', -0.8)], 'intraday')!;
    expect(s.score).toBeGreaterThan(0.1);
    if (s.score > 0.5) expect(s.verdict).toBe('BUY');
  });

  it('garde un achat fort quand tout concorde', () => {
    const s = synthesize([pillar('technical', 0.9), pillar('trend', 0.8), pillar('news', 0.7), pillar('macro', 0.6)], 'intraday')!;
    expect(s.verdict).toBe('STRONG_BUY');
    expect(s.capped).toBeNull();
    expect(s.confidence).toBe('Élevée');
  });

  it('rejette un signal fort quand trop de données manquent', () => {
    const s = synthesize([pillar('technical', 0.9), pillar('trend', null), pillar('news', null), pillar('macro', null)], 'swing')!;
    expect(s.verdict).toBe('BUY');
    expect(s.capped).toContain('données manquantes');
    expect(s.confidence).toBe('Faible');
  });
});
