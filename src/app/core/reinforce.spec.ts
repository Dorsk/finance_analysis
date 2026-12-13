import { describe, expect, it } from 'vitest';
import { ReinforceLine, globalAdvice, isBroad, isLeveraged, lineAdvice, trackedIndex } from './reinforce';

const line = (x: Partial<ReinforceLine>): ReinforceLine => ({
  symbol: 'X', weight: 0.1, swing: 0.1, long: 0.4, trend: 0.3, context: 0.1, belowMa200: false, leveraged: false, broad: false, ...x,
});

describe('renforcement des lignes du PEA', () => {
  it('reconnaît levier, ETF monde et indice suivi', () => {
    expect(isLeveraged('Amundi Nasdaq- 100 Daily (2x) L')).toBe(true);
    expect(isLeveraged('Amundi PEA Nasdaq-100 UCITS ETF Acc')).toBe(false);
    expect(isBroad('iShares MSCI World Swap PEA UCITS ETF')).toBe(true);
    expect(trackedIndex('PUST.PA', 'Amundi PEA Nasdaq-100 UCITS ETF Acc').symbol).toBe('^NDX');
    expect(trackedIndex('PSP5.PA', 'Amundi PEA S&P 500 UCITS ETF Acc').symbol).toBe('^GSPC');
    expect(trackedIndex('WPEA.PA', 'iShares MSCI World Swap PEA UCITS ETF').symbol).toBe('URTH');
    expect(trackedIndex('ETSZ.DE', 'BNP Paribas Easy Stoxx Europe 600 UCITS ETF EUR C').symbol).toBe('^STOXX');
    expect(trackedIndex('MC.PA', 'LVMH').symbol).toBe('^FCHI');
  });

  it('indications par ligne', () => {
    expect(lineAdvice(line({})).action).toBe('buy');
    // Long terme à l'achat, marché en correction : étaler.
    expect(lineAdvice(line({ context: -0.34 })).action).toBe('stagger');
    expect(lineAdvice(line({ swing: -0.2 })).action).toBe('stagger');
    // Ligne trop lourde (hors ETF monde) : conserver.
    expect(lineAdvice(line({ weight: 0.27 })).action).toBe('hold');
    expect(lineAdvice(line({ weight: 0.6, broad: true, context: -0.3 })).action).toBe('stagger');
    // Levier en tendance baissière : ne pas renforcer.
    expect(lineAdvice(line({ leveraged: true, trend: -0.7, belowMa200: true })).action).toBe('avoid');
    // Levier sans historique suffisant (tendance inconnue) mais notes faibles : ne pas renforcer.
    expect(lineAdvice(line({ leveraged: true, trend: null, belowMa200: null, swing: -0.42, long: -0.42 })).reason).toContain('levier');
    expect(lineAdvice(line({ long: 0.05 })).action).toBe('hold');
    expect(lineAdvice(line({ long: -0.3 })).action).toBe('avoid');
    expect(lineAdvice(line({ long: null })).action).toBe('hold');
  });

  it('indication d\'ensemble et priorités', () => {
    const lines = [
      { ...line({ symbol: 'WPEA', weight: 0.6, broad: true, long: 0.38, context: -0.34 }), action: 'stagger' as const },
      { ...line({ symbol: 'ETSZ', weight: 0.03, long: 0.36, context: -0.1 }), action: 'buy' as const },
      { ...line({ symbol: 'LQQ', weight: 0.04, leveraged: true }), action: 'avoid' as const },
    ];
    const g = globalAdvice(lines);
    expect(g.action).toBe('stagger');
    expect(g.priority).toEqual(['ETSZ', 'WPEA']);
    expect(globalAdvice([{ ...line({}), action: 'buy' }]).action).toBe('buy');
    expect(globalAdvice([{ ...line({}), action: 'hold' }]).action).toBe('hold');
  });
});
