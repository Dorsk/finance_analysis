// Indicateurs techniques. Chaque fonction renvoie un tableau aligné sur les bougies,
// avec null tant que la période de calcul n'est pas remplie.

export interface Candle {
  /** Horodatage Unix, en secondes. */
  t: number;
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
}

type Series = (number | null)[];

export function sma(values: number[], period: number): Series {
  const out: Series = [];
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= period) sum -= values[i - period];
    out.push(i >= period - 1 ? sum / period : null);
  }
  return out;
}

export function ema(values: number[], period: number): Series {
  const out: Series = [];
  const k = 2 / (period + 1);
  let prev: number | null = null;
  for (let i = 0; i < values.length; i++) {
    if (i < period - 1) { out.push(null); continue; }
    if (prev === null) {
      prev = values.slice(0, period).reduce((s, v) => s + v, 0) / period;
    } else {
      prev = values[i] * k + prev * (1 - k);
    }
    out.push(prev);
  }
  return out;
}

/** RSI de Wilder. */
export function rsi(values: number[], period = 14): Series {
  const out: Series = [null];
  let gain = 0;
  let loss = 0;
  for (let i = 1; i < values.length; i++) {
    const d = values[i] - values[i - 1];
    const g = Math.max(d, 0);
    const l = Math.max(-d, 0);
    if (i <= period) {
      gain += g / period;
      loss += l / period;
      out.push(i === period ? toRsi(gain, loss) : null);
    } else {
      gain = (gain * (period - 1) + g) / period;
      loss = (loss * (period - 1) + l) / period;
      out.push(toRsi(gain, loss));
    }
  }
  return out;
}

const toRsi = (gain: number, loss: number) => (loss === 0 ? 100 : 100 - 100 / (1 + gain / loss));

export function macd(values: number[], fast = 12, slow = 26, signal = 9): { macd: Series; signal: Series; hist: Series } {
  const f = ema(values, fast);
  const s = ema(values, slow);
  const line = values.map((_, i) => (f[i] !== null && s[i] !== null ? f[i]! - s[i]! : null));
  const start = line.findIndex(v => v !== null);
  const sig: Series = new Array(values.length).fill(null);
  if (start >= 0) {
    const tail = ema(line.slice(start) as number[], signal);
    tail.forEach((v, i) => (sig[start + i] = v));
  }
  return { macd: line, signal: sig, hist: line.map((v, i) => (v !== null && sig[i] !== null ? v - sig[i]! : null)) };
}

export function bollinger(values: number[], period = 20, mult = 2): { mid: Series; upper: Series; lower: Series } {
  const mid = sma(values, period);
  const upper: Series = [];
  const lower: Series = [];
  for (let i = 0; i < values.length; i++) {
    const m = mid[i];
    if (m === null) { upper.push(null); lower.push(null); continue; }
    const win = values.slice(i - period + 1, i + 1);
    const sd = Math.sqrt(win.reduce((s, v) => s + (v - m) ** 2, 0) / period);
    upper.push(m + mult * sd);
    lower.push(m - mult * sd);
  }
  return { mid, upper, lower };
}

/** Average True Range (lissage de Wilder) : volatilité, utile pour placer un stop. */
export function atr(candles: Candle[], period = 14): Series {
  const out: Series = [];
  let prev: number | null = null;
  let acc = 0;
  for (let i = 0; i < candles.length; i++) {
    const c = candles[i];
    const tr = i === 0 ? c.h - c.l : Math.max(c.h - c.l, Math.abs(c.h - candles[i - 1].c), Math.abs(c.l - candles[i - 1].c));
    if (i < period) {
      acc += tr;
      if (i === period - 1) prev = acc / period;
      out.push(prev);
    } else {
      prev = (prev! * (period - 1) + tr) / period;
      out.push(prev);
    }
  }
  return out;
}

/** VWAP réinitialisé à chaque séance (jour calendaire dans le fuseau donné). */
export function vwap(candles: Candle[], timeZone = 'Europe/Paris'): Series {
  const day = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
  const out: Series = [];
  let key = '';
  let pv = 0;
  let vol = 0;
  for (const c of candles) {
    const k = day.format(new Date(c.t * 1000));
    if (k !== key) { key = k; pv = 0; vol = 0; }
    pv += ((c.h + c.l + c.c) / 3) * c.v;
    vol += c.v;
    out.push(vol > 0 ? pv / vol : null);
  }
  return out;
}

// ---- Indicateurs complémentaires (notation technique) -------------------------------------------

/** Moyenne pondérée linéairement. */
export function wma(values: number[], period: number): Series {
  const den = (period * (period + 1)) / 2;
  return values.map((_, i) => {
    if (i < period - 1) return null;
    let s = 0;
    for (let k = 0; k < period; k++) s += values[i - k] * (period - k);
    return s / den;
  });
}

/** Moyenne de Hull : WMA(2·WMA(n/2) − WMA(n), √n). */
export function hma(values: number[], period: number): Series {
  const half = wma(values, Math.floor(period / 2));
  const full = wma(values, period);
  const diff = values.map((_, i) => (half[i] !== null && full[i] !== null ? 2 * half[i]! - full[i]! : null));
  const start = diff.findIndex(v => v !== null);
  const out: Series = new Array(values.length).fill(null);
  if (start < 0) return out;
  wma(diff.slice(start) as number[], Math.floor(Math.sqrt(period))).forEach((v, i) => (out[start + i] = v));
  return out;
}

/** Moyenne pondérée par les volumes. */
export function vwma(candles: Candle[], period: number): Series {
  return candles.map((_, i) => {
    if (i < period - 1) return null;
    let pv = 0, v = 0;
    for (let k = i - period + 1; k <= i; k++) { pv += candles[k].c * candles[k].v; v += candles[k].v; }
    return v > 0 ? pv / v : null;
  });
}

const smaOf = (xs: Series, period: number): Series => {
  const start = xs.findIndex(v => v !== null);
  const out: Series = new Array(xs.length).fill(null);
  if (start < 0) return out;
  sma(xs.slice(start).map(v => v ?? 0), period).forEach((v, i) => (out[start + i] = v));
  return out;
};

/** Stochastique : %K lissé et %D. */
export function stochastic(candles: Candle[], kLen = 14, kSmooth = 3, dLen = 3): { k: Series; d: Series } {
  const raw: Series = candles.map((_, i) => {
    if (i < kLen - 1) return null;
    let hi = -Infinity, lo = Infinity;
    for (let j = i - kLen + 1; j <= i; j++) { hi = Math.max(hi, candles[j].h); lo = Math.min(lo, candles[j].l); }
    return hi > lo ? ((candles[i].c - lo) / (hi - lo)) * 100 : 50;
  });
  const k = smaOf(raw, kSmooth);
  return { k, d: smaOf(k, dLen) };
}

/** Stochastique appliqué au RSI. */
export function stochRsi(values: number[], rsiLen = 14, stochLen = 14, kSmooth = 3, dLen = 3): { k: Series; d: Series } {
  const r = rsi(values, rsiLen);
  const raw: Series = r.map((v, i) => {
    if (v === null || i < stochLen) return null;
    const win = r.slice(i - stochLen + 1, i + 1).filter((x): x is number => x !== null);
    if (win.length < stochLen) return null;
    const hi = Math.max(...win), lo = Math.min(...win);
    return hi > lo ? ((v - lo) / (hi - lo)) * 100 : 50;
  });
  const k = smaOf(raw, kSmooth);
  return { k, d: smaOf(k, dLen) };
}

/** Commodity Channel Index. */
export function cci(candles: Candle[], period = 20): Series {
  const tp = candles.map(c => (c.h + c.l + c.c) / 3);
  const m = sma(tp, period);
  return tp.map((v, i) => {
    if (m[i] === null) return null;
    let dev = 0;
    for (let k = i - period + 1; k <= i; k++) dev += Math.abs(tp[k] - m[i]!);
    dev /= period;
    return dev > 0 ? (v - m[i]!) / (0.015 * dev) : 0;
  });
}

/** ADX et indicateurs directionnels +DI / −DI (lissage de Wilder). */
export function adx(candles: Candle[], period = 14): { adx: Series; plus: Series; minus: Series } {
  const n = candles.length;
  const out = { adx: new Array<number | null>(n).fill(null), plus: new Array<number | null>(n).fill(null), minus: new Array<number | null>(n).fill(null) };
  let tr = 0, pdm = 0, mdm = 0, adxv: number | null = null, dxSum = 0;
  for (let i = 1; i < n; i++) {
    const c = candles[i], p = candles[i - 1];
    const up = c.h - p.h, down = p.l - c.l;
    const t = Math.max(c.h - c.l, Math.abs(c.h - p.c), Math.abs(c.l - p.c));
    const pd = up > down && up > 0 ? up : 0;
    const md = down > up && down > 0 ? down : 0;
    if (i <= period) { tr += t; pdm += pd; mdm += md; }
    else { tr = tr - tr / period + t; pdm = pdm - pdm / period + pd; mdm = mdm - mdm / period + md; }
    if (i < period) continue;
    const plus = tr > 0 ? (100 * pdm) / tr : 0;
    const minus = tr > 0 ? (100 * mdm) / tr : 0;
    const dx = plus + minus > 0 ? (100 * Math.abs(plus - minus)) / (plus + minus) : 0;
    out.plus[i] = plus;
    out.minus[i] = minus;
    if (i < 2 * period - 1) { dxSum += dx; continue; }
    adxv = adxv === null ? (dxSum + dx) / period : (adxv * (period - 1) + dx) / period;
    out.adx[i] = adxv;
  }
  return out;
}

/** Awesome Oscillator : SMA5 − SMA34 des prix médians. */
export function awesome(candles: Candle[]): Series {
  const mid = candles.map(c => (c.h + c.l) / 2);
  const a = sma(mid, 5), b = sma(mid, 34);
  return mid.map((_, i) => (a[i] !== null && b[i] !== null ? a[i]! - b[i]! : null));
}

export function momentum(values: number[], period = 10): Series {
  return values.map((v, i) => (i >= period ? v - values[i - period] : null));
}

export function williamsR(candles: Candle[], period = 14): Series {
  return candles.map((c, i) => {
    if (i < period - 1) return null;
    let hi = -Infinity, lo = Infinity;
    for (let j = i - period + 1; j <= i; j++) { hi = Math.max(hi, candles[j].h); lo = Math.min(lo, candles[j].l); }
    return hi > lo ? ((hi - c.c) / (hi - lo)) * -100 : -50;
  });
}

/** Ultimate Oscillator (7, 14, 28). */
export function ultimate(candles: Candle[], a = 7, b = 14, c = 28): Series {
  const bp: number[] = [], tr: number[] = [];
  candles.forEach((x, i) => {
    const prev = i > 0 ? candles[i - 1].c : x.o;
    bp.push(x.c - Math.min(x.l, prev));
    tr.push(Math.max(x.h, prev) - Math.min(x.l, prev));
  });
  const avg = (i: number, n: number) => {
    let s = 0, t = 0;
    for (let k = i - n + 1; k <= i; k++) { s += bp[k]; t += tr[k]; }
    return t > 0 ? s / t : 0;
  };
  return candles.map((_, i) => (i < c ? null : (100 * (4 * avg(i, a) + 2 * avg(i, b) + avg(i, c))) / 7));
}

/** Ichimoku : conversion (9), base (26), nuage (lignes avancées A et B, valeurs du jour). */
export function ichimoku(candles: Candle[]): { conversion: Series; base: Series; leadA: Series; leadB: Series } {
  const mid = (i: number, n: number) => {
    if (i < n - 1) return null;
    let hi = -Infinity, lo = Infinity;
    for (let j = i - n + 1; j <= i; j++) { hi = Math.max(hi, candles[j].h); lo = Math.min(lo, candles[j].l); }
    return (hi + lo) / 2;
  };
  const conversion = candles.map((_, i) => mid(i, 9));
  const base = candles.map((_, i) => mid(i, 26));
  // Le nuage affiché à l'instant t a été calculé 26 périodes plus tôt.
  const leadA = candles.map((_, i) => (i >= 26 && conversion[i - 26] !== null && base[i - 26] !== null ? (conversion[i - 26]! + base[i - 26]!) / 2 : null));
  const leadB = candles.map((_, i) => (i >= 26 ? mid(i - 26, 52) : null));
  return { conversion, base, leadA, leadB };
}
