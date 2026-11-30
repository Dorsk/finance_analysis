import { buildReprise, makePeaBackup, parsePeaBackup, peaEligibility, peaTax, xirr } from './pea';
import { computeLedger } from './ledger';

describe('PEA', () => {
  it('calcule un rendement annualisé tenant compte des dates', () => {
    // 1 000 € placés, 1 100 € un an plus tard : 10 %.
    expect(xirr([{ date: '2025-01-01', amount: -1000 }, { date: '2026-01-01', amount: 1100 }])!).toBeCloseTo(0.1, 2);
    // Un versement tardif ne dilue pas le rendement.
    const r = xirr([
      { date: '2025-01-01', amount: -1000 },
      { date: '2025-12-01', amount: -1000 },
      { date: '2026-01-01', amount: 2100 },
    ])!;
    expect(r).toBeGreaterThan(0.09);
    expect(xirr([{ date: '2025-01-01', amount: -1000 }])).toBeNull();
  });

  it('impose au PFU avant 5 ans et aux seuls prélèvements sociaux après', () => {
    const young = peaTax(12000, 10000, '2024-01-15', 31.4, new Date('2026-06-01'));
    expect(young.mature).toBe(false);
    expect(young.taxEur).toBeCloseTo(628);
    expect(young.fiveYearsAt).toBe('2029-01-15');
    const old = peaTax(12000, 10000, '2020-01-15', 31.4, new Date('2026-06-01'));
    expect(old.mature).toBe(true);
    expect(old.ratePct).toBeCloseTo(18.6);
    expect(old.taxEur).toBeCloseTo(372);
    expect(old.ctoTaxEur).toBeCloseTo(628);
    expect(peaTax(9000, 10000, '2020-01-15', 31.4).taxEur).toBe(0);
  });

  it('signale les titres non éligibles', () => {
    expect(peaEligibility('MC.PA')).toBe('yes');
    expect(peaEligibility('PUST.PA', 'Amundi PEA Nasdaq-100 UCITS ETF', 'ETF')).toBe('yes');
    expect(peaEligibility('AAPL')).toBe('no');
    expect(peaEligibility('NESN.SW')).toBe('no');
    expect(peaEligibility('CW8.PA', 'Amundi MSCI World Swap', 'ETF')).toBe('check');
  });

  it('sauvegarde et relit le suivi PEA sans perte', () => {
    const txs = buildReprise({ openedAt: '2021-03-01', depositsEur: 10000, cashEur: 500, today: '2026-12-01', lines: [{ symbol: 'PUST.PA', qty: 50, pru: 90 }] });
    const cto = { ...txs[0], id: 'cto', account: undefined };
    const backup = makePeaBackup([...txs, cto], { openedAt: '2021-03-01', ceiling: 150000 }, {
      'PUST.PA': { symbol: 'PUST.PA', name: 'Amundi PEA Nasdaq-100', currency: 'EUR', exchange: 'Paris', ttf: false },
      AAPL: { symbol: 'AAPL', name: 'Apple', currency: 'USD', exchange: 'Nasdaq', ttf: false },
    });
    expect(backup.transactions).toHaveLength(txs.length);
    expect(Object.keys(backup.instruments)).toEqual(['PUST.PA']);
    const back = parsePeaBackup(JSON.stringify(backup));
    expect(back.errors).toEqual([]);
    expect(back.pea?.openedAt).toBe('2021-03-01');
    expect(computeLedger(back.transactions).cashEur).toBeCloseTo(500);
  });

  it('extrait le PEA d’une sauvegarde complète et rejette les fichiers inconnus', () => {
    const txs = buildReprise({ openedAt: '2022-01-10', depositsEur: 5000, cashEur: 5000, today: '2026-12-01', lines: [] });
    const full = { rev: 3, schema: 1, settings: { pea: { openedAt: '2022-01-10', ceiling: 150000 } }, transactions: [...txs, { ...txs[0], id: 'x', account: undefined }] };
    const r = parsePeaBackup(JSON.stringify(full));
    expect(r.transactions).toHaveLength(txs.length);
    expect(parsePeaBackup('{"foo":1}').errors.length).toBe(1);
    expect(parsePeaBackup('pas du json').errors.length).toBe(1);
    const broken = parsePeaBackup(JSON.stringify({ format: 'finance-analysis/pea', version: 1, transactions: [{ id: 'a', type: 'BUY', date: '2024-01-01' }] }));
    expect(broken.transactions).toHaveLength(0);
    expect(broken.errors).toHaveLength(1);
  });

  it('reprend un PEA existant avec le bon solde d’espèces', () => {
    const txs = buildReprise({
      openedAt: '2021-03-01', depositsEur: 20000, cashEur: 1500, today: '2026-11-30',
      lines: [{ symbol: 'PUST.PA', qty: 100, pru: 80 }, { symbol: 'MC.PA', qty: 10, pru: 600, date: '2023-05-10' }],
    });
    expect(txs.every(t => t.account === 'PEA')).toBe(true);
    const l = computeLedger(txs);
    expect(l.cashEur).toBeCloseTo(1500);
    expect(l.depositsEur).toBe(20000);
    expect(l.positions.find(p => p.symbol === 'MC.PA')!.costEur).toBe(6000);
    expect(l.adjustmentsEur).toBeCloseTo(1500 - (20000 - 14000));
  });
});
