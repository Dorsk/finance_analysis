import { Ledger } from './ledger';
import { Transaction } from './models';

// Fiscalité d'un compte-titres ordinaire (résident fiscal français, option PFU par défaut).
// Les moins-values s'imputent sur les plus-values de même nature de l'année, puis des 10 années suivantes.
// Estimation indicative : le formulaire 2074 / l'IFU du courtier font foi.

export interface TaxYear {
  year: number;
  gainsEur: number;
  lossesEur: number;
  /** Plus-values nettes de l'année (avant report). */
  netEur: number;
  /** Moins-values antérieures imputées cette année. */
  carryUsedEur: number;
  /** Base imposable des plus-values. */
  taxableGainsEur: number;
  /** Stock de moins-values reportables en fin d'année. */
  carryForwardEur: number;
  dividendsEur: number;
  withholdingEur: number;
  interestEur: number;
  feesEur: number;
  salesCount: number;
  proceedsEur: number;
  /** Impôt estimé (PFU) sur plus-values + dividendes + intérêts, après crédit de retenue à la source (plafonné). */
  taxEur: number;
}

export function taxYears(
  ledger: Ledger,
  transactions: Transaction[],
  taxRatePct: number,
  priorLosses: { year: number; amount: number }[] = [],
): TaxYear[] {
  const years = new Set<number>();
  for (const t of transactions) years.add(Number(t.date.slice(0, 4)));
  const sorted = [...years].sort();
  // Stock de pertes : { année d'origine, montant restant }.
  const stock = priorLosses.map(l => ({ year: l.year, amount: l.amount })).sort((a, b) => a.year - b.year);
  const rate = taxRatePct / 100;
  // Part impôt sur le revenu du PFU (12,8 %) : seule imputable de la retenue à la source étrangère.
  const irRate = 0.128;

  return sorted.map(year => {
    const sales = ledger.sales.filter(s => s.date.startsWith(String(year)));
    const gains = sales.filter(s => s.pnlEur > 0).reduce((s, x) => s + x.pnlEur, 0);
    const losses = -sales.filter(s => s.pnlEur < 0).reduce((s, x) => s + x.pnlEur, 0);
    const net = gains - losses;
    const txs = transactions.filter(t => t.date.startsWith(String(year)));
    const dividends = txs.filter(t => t.type === 'DIVIDEND').reduce((s, t) => s + t.amount / (t.fx || 1), 0);
    const withholding = txs.filter(t => t.type === 'DIVIDEND').reduce((s, t) => s + (t.withholding ?? 0), 0);
    const interest = txs.filter(t => t.type === 'INTEREST').reduce((s, t) => s + t.amount, 0);
    const fees = txs.reduce((s, t) => s + t.fees.commission + t.fees.ttf + t.fees.fx + t.fees.other, 0);

    // Les pertes de plus de 10 ans sont perdues.
    for (const l of stock) if (year - l.year > 10) l.amount = 0;
    let carryUsed = 0;
    if (net > 0) {
      let toCover = net;
      for (const l of stock) {
        const use = Math.min(l.amount, toCover);
        l.amount -= use;
        toCover -= use;
        carryUsed += use;
        if (toCover <= 0) break;
      }
    } else if (net < 0) {
      stock.push({ year, amount: -net });
    }
    const taxable = Math.max(0, net - carryUsed);
    const withholdingCredit = Math.min(withholding, dividends * irRate);
    const tax = Math.max(0, (taxable + dividends + interest) * rate - withholdingCredit);

    return {
      year, gainsEur: gains, lossesEur: losses, netEur: net, carryUsedEur: carryUsed, taxableGainsEur: taxable,
      carryForwardEur: stock.filter(l => year - l.year < 10).reduce((s, l) => s + l.amount, 0),
      dividendsEur: dividends, withholdingEur: withholding, interestEur: interest, feesEur: fees,
      salesCount: sales.length, proceedsEur: sales.reduce((s, x) => s + x.proceedsEur, 0), taxEur: tax,
    };
  });
}
