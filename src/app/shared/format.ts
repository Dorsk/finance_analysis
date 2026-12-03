import { LOCALE } from '../i18n/i18n';
import { Pipe, PipeTransform } from '@angular/core';

const cache = new Map<string, Intl.NumberFormat>();
function nf(min: number, max: number, signed: boolean): Intl.NumberFormat {
  const key = `${min}:${max}:${signed}`;
  let f = cache.get(key);
  if (!f) {
    f = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: min, maximumFractionDigits: max, signDisplay: signed ? 'exceptZero' : 'auto' });
    cache.set(key, f);
  }
  return f;
}

const CURRENCY_SIGNS: Record<string, string> = { EUR: '€', USD: '$', GBP: '£', GBp: 'p', CHF: 'CHF', JPY: '¥', CAD: 'C$' };

/** Nombre de décimales lisible selon l'ordre de grandeur d'un cours. */
export const priceDecimals = (p: number): number => (p === 0 || Math.abs(p) >= 10 ? 2 : Math.abs(p) >= 1 ? 3 : 4);

export function fmtNum(v: number | null | undefined, decimals = 2, signed = false): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—';
  return nf(decimals, decimals, signed).format(v);
}

export function fmtMoney(v: number | null | undefined, currency = 'EUR', signed = false, decimals?: number): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—';
  const d = decimals ?? (currency === 'EUR' && Math.abs(v) >= 100000 ? 0 : 2);
  return `${nf(d, d, signed).format(v)} ${CURRENCY_SIGNS[currency] ?? currency}`;
}

export function fmtPrice(v: number | null | undefined, currency?: string): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—';
  const s = nf(priceDecimals(v), priceDecimals(v), false).format(v);
  return currency ? `${s} ${CURRENCY_SIGNS[currency] ?? currency}` : s;
}

export function fmtPct(v: number | null | undefined, signed = true, decimals = 2): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—';
  return `${nf(decimals, decimals, signed).format(v)} %`;
}

export function fmtDuration(min: number): string {
  if (!Number.isFinite(min)) return '—';
  if (min < 60) return `${Math.round(min)} min`;
  if (min < 60 * 24) return `${Math.floor(min / 60)} h ${String(Math.round(min % 60)).padStart(2, '0')}`;
  return `${Math.round(min / 60 / 24)} j`;
}

export function fmtDate(iso: string | number | null | undefined, withTime = true): string {
  if (iso === null || iso === undefined) return '—';
  const d = typeof iso === 'number' ? new Date(iso * 1000) : new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(LOCALE, withTime ? { dateStyle: 'short', timeStyle: 'short' } : { dateStyle: 'short' });
}

/** Classe CSS pos / neg selon le signe. */
export const signClass = (v: number | null | undefined): string => (!v || !Number.isFinite(v) ? '' : v > 0 ? 'pos' : 'neg');

@Pipe({ name: 'money' })
export class MoneyPipe implements PipeTransform {
  transform(v: number | null | undefined, currency = 'EUR', signed = false, decimals?: number): string {
    return fmtMoney(v, currency, signed, decimals);
  }
}

@Pipe({ name: 'price' })
export class PricePipe implements PipeTransform {
  transform(v: number | null | undefined, currency?: string): string {
    return fmtPrice(v, currency);
  }
}

@Pipe({ name: 'pct' })
export class PctPipe implements PipeTransform {
  transform(v: number | null | undefined, signed = true, decimals = 2): string {
    return fmtPct(v, signed, decimals);
  }
}

@Pipe({ name: 'num' })
export class NumPipe implements PipeTransform {
  transform(v: number | null | undefined, decimals = 2, signed = false): string {
    return fmtNum(v, decimals, signed);
  }
}

@Pipe({ name: 'when' })
export class WhenPipe implements PipeTransform {
  transform(v: string | number | null | undefined, withTime = true): string {
    return fmtDate(v, withTime);
  }
}

@Pipe({ name: 'duration' })
export class DurationPipe implements PipeTransform {
  transform(min: number): string {
    return fmtDuration(min);
  }
}

@Pipe({ name: 'sign' })
export class SignPipe implements PipeTransform {
  transform(v: number | null | undefined): string {
    return signClass(v);
  }
}

export const FORMAT_PIPES = [MoneyPipe, PricePipe, PctPipe, NumPipe, WhenPipe, DurationPipe, SignPipe] as const;

/** Date-heure locale au format des champs <input type="datetime-local">. */
export function localIso(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** Nom court pour la recherche d'actualité (« LVMH Moët Hennessy - Louis Vuitton, SE » → « LVMH Moët Hennessy »). */
export function shortName(name: string): string {
  return name.split(/[,(]| - /)[0].replace(/\b(S\.?A\.?|SE|Inc\.?|Corp(oration)?\.?|plc|N\.V\.|AG|Ltd\.?|Holdings?)\b\.?/gi, '').trim();
}
