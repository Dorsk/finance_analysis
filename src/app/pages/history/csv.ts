import { Transaction, TxType, accountOf, uid } from '../../core/models';

// CSV au format Excel français : séparateur « ; », décimales à virgule. L'import accepte aussi « , » et le point décimal.

const COLUMNS = ['date', 'type', 'symbole', 'quantite', 'prix', 'montant', 'change', 'courtage', 'ttf', 'frais_change', 'autres_frais', 'retenue', 'setup', 'note', 'id', 'compte'] as const;
const TYPES: TxType[] = ['BUY', 'SELL', 'DIVIDEND', 'DEPOSIT', 'WITHDRAWAL', 'FEE', 'INTEREST', 'ADJUSTMENT'];
const FR_TYPES: Record<string, TxType> = {
  achat: 'BUY', vente: 'SELL', dividende: 'DIVIDEND', depot: 'DEPOSIT', dépôt: 'DEPOSIT', retrait: 'WITHDRAWAL', frais: 'FEE', interets: 'INTEREST', intérêts: 'INTEREST', regularisation: 'ADJUSTMENT', régularisation: 'ADJUSTMENT',
};

const num = (v: number | undefined) => (v === undefined || v === 0 ? '' : String(v).replace('.', ','));
const quote = (s: string | undefined) => (s && /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s ?? '');

export function toCsv(list: Transaction[]): string {
  const rows = list.map(t =>
    [
      t.date, t.type, t.symbol ?? '', num(t.qty), num(t.price), num(t.amount), num(t.fx === 1 ? 0 : t.fx), num(t.fees.commission),
      num(t.fees.ttf), num(t.fees.fx), num(t.fees.other), num(t.withholding), quote(t.setup), quote(t.note), t.id, accountOf(t),
    ].join(';'),
  );
  return '﻿' + [COLUMNS.join(';'), ...rows].join('\r\n');
}

function splitLine(line: string, sep: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (inQ) {
      if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') inQ = false;
      else cur += c;
    } else if (c === '"') inQ = true;
    else if (c === sep) { out.push(cur); cur = ''; }
    else cur += c;
  }
  out.push(cur);
  return out.map(s => s.trim());
}

/** Lit un CSV au format exporté. Renvoie les transactions valides et la liste des lignes rejetées. */
export function fromCsv(text: string): { items: Transaction[]; errors: string[] } {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/).filter(l => l.trim());
  if (!lines.length) return { items: [], errors: ['Fichier vide.'] };
  const sep = lines[0].includes(';') ? ';' : ',';
  const head = splitLine(lines[0], sep).map(h => h.toLowerCase());
  const col = (row: string[], name: (typeof COLUMNS)[number]) => row[head.indexOf(name)] ?? '';
  const n = (s: string) => (s ? Number(s.replace(/\s/g, '').replace(',', '.')) : 0);
  const items: Transaction[] = [];
  const errors: string[] = [];
  lines.slice(1).forEach((line, i) => {
    const row = splitLine(line, sep);
    const rawType = col(row, 'type');
    const type = (TYPES.includes(rawType.toUpperCase() as TxType) ? rawType.toUpperCase() : FR_TYPES[rawType.toLowerCase()]) as TxType | undefined;
    const date = col(row, 'date');
    if (!type || !/^\d{4}-\d{2}-\d{2}/.test(date)) { errors.push(`Ligne ${i + 2} : type ou date invalide.`); return; }
    const t: Transaction = {
      id: col(row, 'id') || uid(),
      date: date.length === 10 ? date + 'T12:00' : date.slice(0, 16),
      type,
      symbol: col(row, 'symbole') || undefined,
      qty: n(col(row, 'quantite')),
      price: n(col(row, 'prix')),
      amount: n(col(row, 'montant')),
      fx: n(col(row, 'change')) || 1,
      fees: { commission: n(col(row, 'courtage')), ttf: n(col(row, 'ttf')), fx: n(col(row, 'frais_change')), other: n(col(row, 'autres_frais')) },
      withholding: n(col(row, 'retenue')) || undefined,
      setup: col(row, 'setup') || undefined,
      note: col(row, 'note') || undefined,
      account: col(row, 'compte').toUpperCase() === 'PEA' ? 'PEA' : undefined,
    };
    const trade = type === 'BUY' || type === 'SELL';
    if ((trade || type === 'DIVIDEND') && !t.symbol) { errors.push(`Ligne ${i + 2} : symbole manquant.`); return; }
    if (trade && !(t.qty > 0 && t.price > 0)) { errors.push(`Ligne ${i + 2} : quantité ou prix invalide.`); return; }
    if (!trade && (type === 'ADJUSTMENT' ? !t.amount : !(t.amount > 0))) { errors.push(`Ligne ${i + 2} : montant invalide.`); return; }
    if ([t.qty, t.price, t.amount, t.fx, t.fees.commission].some(x => !Number.isFinite(x))) { errors.push(`Ligne ${i + 2} : nombre illisible.`); return; }
    items.push(t);
  });
  return { items, errors };
}

export function download(name: string, content: string, type: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
