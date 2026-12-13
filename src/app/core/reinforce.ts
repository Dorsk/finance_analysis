// Indication de renforcement des lignes du PEA (panneau « Renforcer ? » du suivi PEA) : notes court terme (swing) et
// long terme de l'algorithme, contexte de marché de l'indice de chaque ligne, levier, concentration.
// Une aide à la décision, pas un conseil en investissement.

import { benchmarkFor } from './analysis';

export type ReinforceAction = 'buy' | 'stagger' | 'hold' | 'avoid';

export const REINFORCE_LABELS: Record<ReinforceAction, string> = {
  buy: 'Renforcer',
  stagger: 'Renforcer progressivement',
  hold: 'Conserver',
  avoid: 'Ne pas renforcer',
};

/** Ligne au-delà de laquelle on évite de concentrer davantage (hors ETF monde, déjà diversifié). */
export const MAX_WEIGHT = 0.25;

/** ETF à effet de levier (×2, ×3, « Leveraged », « Daily (2x) »…). */
export function isLeveraged(name: string): boolean {
  return /\b[23]x\b|\bx[23]\b|leverag|levier|daily\s*\(\s*[23]x\s*\)/i.test(name);
}

/** ETF monde (MSCI World, ACWI, All-World) : déjà diversifié, pas de plafond de concentration. */
export function isBroad(name: string): boolean {
  return /\b(msci world|world|acwi|all[- ]world)\b/i.test(name);
}

/** Indice suivi par un ETF, d'après son nom ; à défaut, indice de la place de cotation (actions). */
export function trackedIndex(symbol: string, name: string): { symbol: string; label: string } {
  const n = name.toLowerCase();
  if (/nasdaq/.test(n)) return { symbol: '^NDX', label: 'Nasdaq 100' };
  if (/s&p\s*500|sp\s*500/.test(n)) return { symbol: '^GSPC', label: 'S&P 500' };
  if (/emerging|émergent/.test(n)) return { symbol: 'EEM', label: 'MSCI Emerging' };
  if (isBroad(name)) return { symbol: 'URTH', label: 'MSCI World' };
  if (/stoxx\s*(europe\s*)?600|europe\s*600|msci europe|stoxx europe/.test(n)) return { symbol: '^STOXX', label: 'STOXX 600' };
  if (/euro\s*stoxx\s*50/.test(n)) return { symbol: '^STOXX50E', label: 'Euro Stoxx 50' };
  if (/cac\s*40/.test(n)) return { symbol: '^FCHI', label: 'CAC 40' };
  if (/japan|japon|topix|nikkei/.test(n)) return { symbol: '^N225', label: 'Nikkei 225' };
  return benchmarkFor(symbol);
}

export interface ReinforceLine {
  symbol: string;
  /** Part de la ligne dans les titres du PEA (0…1). */
  weight: number;
  /** Notes de l'algorithme (−1…+1) : court terme (swing) et long terme ; null si indisponible. */
  swing: number | null;
  long: number | null;
  /** Pilier tendance de fond (−1…+1). */
  trend: number | null;
  /** Contexte de marché de l'indice de la ligne (pilier « contexte », −1…+1). */
  context: number | null;
  /** Cours sous sa moyenne mobile 200 jours. */
  belowMa200: boolean | null;
  leveraged: boolean;
  broad: boolean;
}

const note = (s: number | null) => (s === null ? '—' : `${Math.round((s + 1) * 50)}/100`);

/** Indication pour une ligne, avec sa raison. */
export function lineAdvice(x: ReinforceLine): { action: ReinforceAction; reason: string } {
  if (x.long === null) return { action: 'hold', reason: 'analyse indisponible : pas d\'indication' };
  // Levier : renforcé seulement en tendance haussière nette (historique incomplet ou notes faibles : prudence).
  if (x.leveraged && ((x.trend ?? 0) < 0 || x.belowMa200 || (x.swing ?? 0) < -0.1 || x.long <= 0.1)) {
    return { action: 'avoid', reason: 'ETF à levier en tendance baissière : le levier quotidien amplifie les pertes et érode la valeur dans un marché agité' };
  }
  if (x.long < -0.1) return { action: 'avoid', reason: `note long terme ${note(x.long)} : défavorable` };
  if (x.long <= 0.1) return { action: 'hold', reason: `note long terme ${note(x.long)} : neutre` };
  if (!x.broad && x.weight > MAX_WEIGHT) {
    return { action: 'hold', reason: `long terme ${note(x.long)} favorable, mais la ligne pèse déjà ${Math.round(x.weight * 100)} % du PEA : éviter de concentrer davantage` };
  }
  if ((x.swing ?? 0) < -0.1 || (x.context ?? 0) < -0.2) {
    return { action: 'stagger', reason: `long terme ${note(x.long)} favorable, court terme ${note(x.swing)} et marché ${note(x.context)} : étaler les achats` };
  }
  return { action: 'buy', reason: `long terme ${note(x.long)} et court terme ${note(x.swing)} favorables, marché ${note(x.context)}` };
}

/** Indication d'ensemble et lignes à renforcer en priorité. */
export function globalAdvice(lines: (ReinforceLine & { action: ReinforceAction })[]): { action: ReinforceAction; text: string; priority: string[] } {
  const candidates = lines.filter(l => l.action === 'buy' || l.action === 'stagger');
  if (!lines.length) return { action: 'hold', text: 'Aucune ligne à analyser.', priority: [] };
  if (!candidates.length) {
    return { action: 'hold', text: 'Attendre : aucune ligne n\'est à l\'achat sur le long terme d\'après l\'algorithme.', priority: [] };
  }
  // Priorité : « Renforcer » avant « progressivement », puis meilleure note long terme, puis ligne la moins lourde.
  const priority = [...candidates]
    .sort((a, b) => (a.action === b.action ? 0 : a.action === 'buy' ? -1 : 1) || (b.long ?? 0) - (a.long ?? 0) || a.weight - b.weight)
    .map(l => l.symbol);
  const known = lines.filter(l => l.context !== null);
  const w = known.reduce((s, l) => s + l.weight, 0);
  const ctx = w ? known.reduce((s, l) => s + l.weight * l.context!, 0) / w : null;
  const staggered = candidates.filter(l => l.action === 'stagger').reduce((s, l) => s + l.weight, 0)
    >= candidates.filter(l => l.action === 'buy').reduce((s, l) => s + l.weight, 0);
  if ((ctx !== null && ctx < -0.2) || staggered) {
    return {
      action: 'stagger', priority,
      text: `Marché en repli (contexte ${note(ctx)}) mais notes long terme favorables : renforcer en plusieurs versements étalés (par exemple 3 ou 4 sur un mois) plutôt qu'en une fois.`,
    };
  }
  return { action: 'buy', priority, text: `Contexte de marché ${note(ctx)} et notes long terme favorables : conditions plutôt propices pour renforcer.` };
}
