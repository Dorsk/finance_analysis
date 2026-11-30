// Modèle de données du portefeuille. Tout est sérialisé tel quel dans data/store.json.
// Conventions :
//  - les prix sont exprimés dans la devise de l'instrument (USD pour AAPL, EUR pour MC.PA) ;
//  - `fx` est le cours de 1 EUR dans la devise de l'instrument (EUR/USD = 1,08 → fx = 1,08 ; EUR → 1) :
//    montant en euros = montant en devise / fx ;
//  - les frais sont toujours en euros (c'est ainsi que les courtiers français les débitent).

export type TxType = 'BUY' | 'SELL' | 'DIVIDEND' | 'DEPOSIT' | 'WITHDRAWAL' | 'FEE' | 'INTEREST' | 'ADJUSTMENT';

/** Enveloppe : compte-titres ordinaire ou plan d'épargne en actions. */
export type AccountId = 'CTO' | 'PEA';
export const ACCOUNT_LABELS: Record<AccountId, string> = { CTO: 'Compte-titres', PEA: 'PEA' };
/** Les transactions sans compte (saisies avant l'ajout du PEA) appartiennent au CTO. */
export const accountOf = (t: { account?: AccountId }): AccountId => t.account ?? 'CTO';

export interface FeeBreakdown {
  /** Courtage. */
  commission: number;
  /** Taxe sur les transactions financières (achats de grandes capitalisations françaises). */
  ttf: number;
  /** Frais de change. */
  fx: number;
  /** Autres frais (bourse étrangère, frais réglementaires…). */
  other: number;
}

export interface Transaction {
  id: string;
  /** Date et heure ISO (heure locale de saisie). */
  date: string;
  type: TxType;
  symbol?: string;
  /** Nombre de titres (achat / vente). */
  qty: number;
  /** Prix unitaire en devise de l'instrument (achat / vente). */
  price: number;
  /** Montant brut en devise (dividende) ou en euros (dépôt, retrait, frais, intérêts). */
  amount: number;
  /** Retenue à la source sur dividende, en euros. */
  withholding?: number;
  fx: number;
  fees: FeeBreakdown;
  /** Stratégie / configuration de trading (breakout, pullback…) pour les statistiques. */
  setup?: string;
  note?: string;
  /** Ordre (stop, objectif…) dont l'exécution a créé la transaction. */
  orderId?: string;
  /** Enveloppe (CTO par défaut). */
  account?: AccountId;
}

export interface Instrument {
  symbol: string;
  name: string;
  currency: string;
  exchange: string;
  /** Soumis à la TTF française (capitalisation > 1 Md€, siège en France). */
  ttf: boolean;
}

export type OrderKind =
  | 'STOP_LOSS'
  | 'TAKE_PROFIT'
  | 'TRAILING_STOP'
  | 'BUY_LIMIT'
  | 'BUY_STOP'
  | 'ALERT_ABOVE'
  | 'ALERT_BELOW';

export type OrderStatus = 'ACTIVE' | 'TRIGGERED' | 'EXECUTED' | 'CANCELLED' | 'EXPIRED';

/**
 * Ordre surveillé localement. L'outil ne passe aucun ordre chez le courtier :
 * il alerte quand le seuil est atteint et propose d'enregistrer l'exécution.
 */
export interface Order {
  id: string;
  symbol: string;
  kind: OrderKind;
  qty: number;
  /** Seuil de déclenchement (pour un stop suiveur : stop courant). */
  trigger: number;
  /** Stop suiveur : écart en % sous le plus haut. */
  trailPct?: number;
  /** Stop suiveur : écart absolu en devise sous le plus haut (prioritaire sur trailPct). */
  trailAmount?: number;
  /** Plus haut atteint depuis la création (stop suiveur). */
  highWater?: number;
  /** Les ordres d'un même groupe s'annulent mutuellement (OCO : stop + objectif). */
  ocoGroup?: string;
  /** DAY : expire à la fin de la séance de création ; GTC : jusqu'à annulation. */
  validity: 'DAY' | 'GTC';
  status: OrderStatus;
  createdAt: string;
  triggeredAt?: string;
  triggeredPrice?: number;
  note?: string;
  /** Ordre d'achat en attente : stop et objectif à créer une fois l'achat exécuté. */
  planStop?: number;
  planTarget?: number;
}

export interface FeeSchedule {
  /** Paliers par montant d'ordre en euros : le premier palier dont `upTo` couvre le montant s'applique. */
  tiers: { upTo: number | null; fixed: number; pct: number }[];
  min: number;
  /** Frais de change en % (marchés hors zone euro). */
  fxPct: number;
  /** Autres frais en % du montant (ex. frais de place étrangère). */
  otherPct: number;
}

export interface BrokerProfile {
  id: string;
  name: string;
  /** Marchés en euros (Euronext, Xetra…). */
  euro: FeeSchedule;
  /** Marchés en devise étrangère (US…). */
  foreign: FeeSchedule;
}

export interface Settings {
  brokerId: string;
  brokers: BrokerProfile[];
  /** Risque maximal par trade, en % du capital. */
  riskPerTradePct: number;
  /** Perte journalière maximale, en % du capital : au-delà, le tableau de bord le signale. */
  maxDailyLossPct: number;
  /** Prélèvement forfaitaire unique (impôt + prélèvements sociaux), en %. */
  taxRatePct: number;
  /** Taux de TTF, en %. */
  ttfRatePct: number;
  /** Rafraîchissement des cours, en secondes. */
  refreshSec: number;
  /** Notifications du navigateur au déclenchement d'un ordre. */
  notify: boolean;
  /** Pertes reportables antérieures à la première année suivie (montant positif, en euros). */
  priorLosses: { year: number; amount: number }[];
  /** PEA : date d'ouverture (point de départ des 5 ans) et plafond des versements. */
  pea: { openedAt: string | null; ceiling: number };
}

export interface Store {
  rev: number;
  schema: 1;
  savedAt?: string;
  settings: Settings;
  instruments: Record<string, Instrument>;
  transactions: Transaction[];
  orders: Order[];
  watchlist: string[];
}

export const NO_FEES: FeeBreakdown = { commission: 0, ttf: 0, fx: 0, other: 0 };

export const totalFees = (f: FeeBreakdown): number => f.commission + f.ttf + f.fx + f.other;

export const uid = (): string =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/** Grilles d'exemple : à remplacer par la grille réelle du courtier (Paramètres). */
export const DEFAULT_BROKERS: BrokerProfile[] = [
  {
    id: 'tiers',
    name: 'Courtier en ligne — grille à paliers (exemple)',
    euro: {
      tiers: [
        { upTo: 500, fixed: 1.99, pct: 0 },
        { upTo: 2000, fixed: 3.9, pct: 0 },
        { upTo: null, fixed: 0, pct: 0.19 },
      ],
      min: 0,
      fxPct: 0,
      otherPct: 0,
    },
    foreign: {
      tiers: [{ upTo: null, fixed: 0, pct: 0.2 }],
      min: 9.9,
      fxPct: 0.25,
      otherPct: 0,
    },
  },
  {
    id: 'flat',
    name: 'Néo-courtier — frais fixes (exemple)',
    euro: { tiers: [{ upTo: null, fixed: 1, pct: 0 }], min: 0, fxPct: 0, otherPct: 0 },
    foreign: { tiers: [{ upTo: null, fixed: 1, pct: 0 }], min: 0, fxPct: 0, otherPct: 0 },
  },
];

export function defaultStore(): Store {
  return {
    rev: 0,
    schema: 1,
    settings: {
      brokerId: 'tiers',
      brokers: structuredClone(DEFAULT_BROKERS),
      riskPerTradePct: 1,
      maxDailyLossPct: 3,
      taxRatePct: 31.4,
      ttfRatePct: 0.4,
      refreshSec: 15,
      notify: true,
      priorLosses: [],
      pea: { openedAt: null, ceiling: 150_000 },
    },
    instruments: {},
    transactions: [],
    orders: [],
    watchlist: ['^FCHI', 'MC.PA', 'AIR.PA', 'AAPL', 'NVDA'],
  };
}
