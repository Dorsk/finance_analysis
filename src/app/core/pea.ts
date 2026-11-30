// Plan d'épargne en actions : rendement, fiscalité au retrait, éligibilité, reprise des positions existantes.
// Rappel des règles (résident fiscal français) :
//  - versements plafonnés (150 000 € pour un PEA classique) ; les plus-values ne sont pas imposées tant qu'elles restent dans le plan ;
//  - retrait avant 5 ans : clôture du plan (sauf exceptions) et gain imposé au PFU (impôt + prélèvements sociaux) ;
//  - retrait après 5 ans : seuls les prélèvements sociaux s'appliquent, sur la part de gain du retrait.

import { Instrument, NO_FEES, Transaction, uid } from './models';

/** Part impôt sur le revenu du PFU ; le reste du taux global correspond aux prélèvements sociaux. */
export const IR_RATE_PCT = 12.8;

export interface Flow {
  /** AAAA-MM-JJ (ou date ISO). */
  date: string;
  /** Point de vue de l'épargnant : versement négatif, retrait ou valeur finale positifs. */
  amount: number;
}

/**
 * Taux de rendement interne annualisé (XIRR) : le taux qui annule la valeur actuelle des flux.
 * Tient compte de la date de chaque versement. Null si non calculable.
 */
export function xirr(flows: Flow[]): number | null {
  if (flows.length < 2 || !flows.some(f => f.amount < 0) || !flows.some(f => f.amount > 0)) return null;
  const t0 = Date.parse(flows[0].date.slice(0, 10));
  const years = flows.map(f => (Date.parse(f.date.slice(0, 10)) - t0) / (365.25 * 864e5));
  const npv = (r: number) => flows.reduce((s, f, i) => s + f.amount / Math.pow(1 + r, years[i]), 0);
  let lo = -0.9999, hi = 10;
  let flo = npv(lo), fhi = npv(hi);
  if (flo * fhi > 0) return null;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    const fm = npv(mid);
    if (Math.abs(fm) < 1e-7) return mid;
    if (flo * fm < 0) { hi = mid; fhi = fm; } else { lo = mid; flo = fm; }
  }
  return (lo + hi) / 2;
}

export interface PeaTax {
  /** Ancienneté du plan, en années. */
  ageYears: number | null;
  /** Date des 5 ans (AAAA-MM-JJ). */
  fiveYearsAt: string | null;
  mature: boolean;
  /** Gain imposable en cas de clôture aujourd'hui : valeur − versements nets. */
  gainEur: number;
  /** Taux appliqué au gain (%) : PFU avant 5 ans, prélèvements sociaux après. */
  ratePct: number;
  taxEur: number;
  /** Même gain dans un compte-titres (PFU) : l'économie d'impôt apportée par le PEA. */
  ctoTaxEur: number;
}

export function peaTax(valueEur: number, netDepositsEur: number, openedAt: string | null, pfuPct: number, today = new Date()): PeaTax {
  const gain = valueEur - netDepositsEur;
  const socialPct = Math.max(0, pfuPct - IR_RATE_PCT);
  let ageYears: number | null = null;
  let fiveYearsAt: string | null = null;
  let mature = false;
  if (openedAt) {
    const open = new Date(openedAt.slice(0, 10) + 'T00:00:00');
    ageYears = (today.getTime() - open.getTime()) / (365.25 * 864e5);
    const five = new Date(open);
    five.setFullYear(open.getFullYear() + 5);
    // Date locale (toISOString passerait en UTC et reculerait d'un jour en France).
    fiveYearsAt = `${five.getFullYear()}-${String(five.getMonth() + 1).padStart(2, '0')}-${String(five.getDate()).padStart(2, '0')}`;
    mature = today >= five;
  }
  const ratePct = mature ? socialPct : pfuPct;
  const taxable = Math.max(0, gain);
  return { ageYears, fiveYearsAt, mature, gainEur: gain, ratePct, taxEur: (taxable * ratePct) / 100, ctoTaxEur: (taxable * pfuPct) / 100 };
}

/**
 * Éligibilité indicative : sociétés de l'Union européenne / EEE, ETF « PEA ». Les actions américaines, suisses
 * et britanniques ne le sont pas. Toujours vérifier auprès du courtier (un titre coté à Paris peut être étranger).
 */
export function peaEligibility(symbol: string, name = '', type = ''): 'yes' | 'no' | 'check' {
  if (symbol.startsWith('^') || symbol.includes('=')) return 'no';
  if (/\bPEA\b/i.test(name)) return 'yes';
  const suffix = symbol.match(/\.[A-Z]+$/)?.[0] ?? '';
  if (!suffix || ['.L', '.SW', '.TO', '.HK', '.T', '.AX'].includes(suffix)) return 'no';
  const eu = ['.PA', '.DE', '.F', '.AS', '.BR', '.MI', '.MC', '.LS', '.HE', '.IR', '.VI', '.CO', '.ST', '.OL', '.WA', '.AT', '.LU', '.PR'];
  if (!eu.includes(suffix)) return 'check';
  // Un ETF sans « PEA » dans son nom n'est éligible que s'il est investi à 75 % en actions européennes.
  return type === 'ETF' ? 'check' : 'yes';
}

export interface RepriseLine {
  symbol: string;
  qty: number;
  /** Prix de revient unitaire en euros, frais inclus (tel qu'affiché par le courtier). */
  pru: number;
  /** Date d'achat (à défaut : ouverture du plan). */
  date?: string;
}

export interface Reprise {
  openedAt: string;
  /** Total des versements depuis l'ouverture (net des retraits). */
  depositsEur: number;
  /** Espèces disponibles aujourd'hui sur le PEA. */
  cashEur: number;
  lines: RepriseLine[];
  /** Date de la reprise (AAAA-MM-JJ). */
  today: string;
}

/**
 * Transactions de départ d'un PEA existant : versements à l'ouverture, achat de chaque ligne à son PRU, puis
 * une régularisation pour que les espèces correspondent au solde réel (gains réalisés, dividendes et frais passés).
 */
export function buildReprise(r: Reprise): Transaction[] {
  const base = { qty: 0, price: 0, amount: 0, fx: 1, fees: { ...NO_FEES }, account: 'PEA' as const };
  const out: Transaction[] = [
    { ...base, id: uid(), date: `${r.openedAt}T09:00`, type: 'DEPOSIT', amount: r.depositsEur, note: 'Reprise : versements cumulés depuis l’ouverture' },
  ];
  let cost = 0;
  for (const l of r.lines) {
    cost += l.qty * l.pru;
    out.push({ ...base, id: uid(), date: `${(l.date || r.openedAt).slice(0, 10)}T10:00`, type: 'BUY', symbol: l.symbol, qty: l.qty, price: l.pru, note: 'Reprise : position existante (au PRU)' });
  }
  const diff = Math.round((r.cashEur - (r.depositsEur - cost)) * 100) / 100;
  if (Math.abs(diff) >= 0.01) {
    out.push({ ...base, id: uid(), date: `${r.today}T08:00`, type: 'ADJUSTMENT', amount: diff, note: 'Reprise : gains réalisés, dividendes et frais antérieurs au suivi' });
  }
  return out;
}

// ---- Sauvegarde du suivi PEA ---------------------------------------------------------------------

export const PEA_BACKUP_FORMAT = 'finance-analysis/pea';

export interface PeaBackup {
  format: typeof PEA_BACKUP_FORMAT;
  version: 1;
  exportedAt: string;
  pea: { openedAt: string | null; ceiling: number };
  /** Noms, devises et places des valeurs du PEA (pour un import dans un autre poste). */
  instruments: Record<string, Instrument>;
  transactions: Transaction[];
}

export function makePeaBackup(
  transactions: Transaction[],
  pea: PeaBackup['pea'],
  instruments: Record<string, Instrument>,
  now = new Date(),
): PeaBackup {
  const txs = transactions.filter(t => t.account === 'PEA').sort((a, b) => a.date.localeCompare(b.date));
  const used = new Set(txs.map(t => t.symbol).filter((s): s is string => !!s));
  return {
    format: PEA_BACKUP_FORMAT,
    version: 1,
    exportedAt: now.toISOString(),
    pea,
    instruments: Object.fromEntries(Object.entries(instruments).filter(([s]) => used.has(s))),
    transactions: txs,
  };
}

export interface PeaImport {
  transactions: Transaction[];
  pea: PeaBackup['pea'] | null;
  instruments: Record<string, Instrument>;
  errors: string[];
}

const TX_TYPES = new Set(['BUY', 'SELL', 'DIVIDEND', 'DEPOSIT', 'WITHDRAWAL', 'FEE', 'INTEREST', 'ADJUSTMENT']);

/**
 * Lit une sauvegarde JSON : fichier « Suivi PEA » exporté, ou sauvegarde complète de l'outil
 * (seule la partie PEA est reprise). Les transactions sont validées et rattachées au PEA.
 */
export function parsePeaBackup(text: string): PeaImport {
  const out: PeaImport = { transactions: [], pea: null, instruments: {}, errors: [] };
  let data: unknown;
  try {
    data = JSON.parse(text.replace(/^\ufeff/, ''));
  } catch {
    out.errors.push('Fichier JSON illisible.');
    return out;
  }
  const d = data as Partial<PeaBackup> & { settings?: { pea?: PeaBackup['pea'] }; schema?: number };
  let list: unknown[];
  if (d.format === PEA_BACKUP_FORMAT) {
    list = d.transactions ?? [];
    out.pea = d.pea ?? null;
  } else if (Array.isArray(d.transactions) && d.settings) {
    // Sauvegarde complète : uniquement les transactions du PEA.
    list = d.transactions.filter(t => (t as Transaction).account === 'PEA');
    out.pea = d.settings.pea ?? null;
    if (!list.length) out.errors.push('Cette sauvegarde complète ne contient aucune transaction PEA.');
  } else {
    out.errors.push('Ce fichier n’est pas une sauvegarde du suivi PEA.');
    return out;
  }
  out.instruments = (d.instruments as Record<string, Instrument>) ?? {};
  list.forEach((raw, i) => {
    const t = raw as Transaction;
    const trade = t?.type === 'BUY' || t?.type === 'SELL';
    const ok =
      t && typeof t.id === 'string' && TX_TYPES.has(t.type) && /^\d{4}-\d{2}-\d{2}/.test(t.date ?? '') &&
      (!trade || (t.symbol && t.qty > 0 && t.price > 0)) && (trade || Number.isFinite(t.amount)) && t.fees && typeof t.fees === 'object';
    if (!ok) {
      out.errors.push(`Transaction n° ${i + 1} ignorée (incomplète).`);
      return;
    }
    out.transactions.push({ ...t, fx: t.fx || 1, account: 'PEA' });
  });
  if (out.pea && (typeof out.pea.ceiling !== 'number' || out.pea.ceiling <= 0)) out.pea = { openedAt: out.pea.openedAt ?? null, ceiling: 150_000 };
  return out;
}
