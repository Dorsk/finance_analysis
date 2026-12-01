// Sentiment de l'actualité par mots-clés (français + anglais), sans service externe.
//
// Méthode :
//  - chaque titre est normalisé (minuscules, sans accents) puis comparé à un lexique financier pondéré ;
//    les expressions (« hausse des taux », « beats estimates ») passent avant les mots seuls et « consomment »
//    le texte pour éviter un double comptage ;
//  - une négation juste avant (« not », « pas », « sans »…) inverse partiellement le sens ;
//  - note du titre = tanh(somme / 1,5), entre −1 et +1 ;
//  - agrégat : moyenne pondérée par la fraîcheur (demi-vie réglable), les titres neutres comptent pour moitié.
// Limites : ni ironie ni contexte ; un titre peut citer la société sans la concerner directement.

export interface NewsHeadline {
  title: string;
  link?: string;
  publisher?: string;
  /** Secondes Unix. */
  time: number | null;
  lang?: string;
}

export interface ScoredHeadline extends NewsHeadline {
  score: number;
  /** Termes reconnus, pour l'explication. */
  hits: string[];
}

export interface SentimentSummary {
  /** −1 … +1 ; null si trop peu de titres notés. */
  score: number | null;
  total: number;
  positive: number;
  negative: number;
  /** Titres des dernières 24 h. */
  last24h: number;
  items: ScoredHeadline[];
}

type Entry = [pattern: string, weight: number];

// Expressions d'abord (elles neutralisent les mots qu'elles contiennent), puis les racines.
const PHRASES: Entry[] = [
  // Anglais
  ['beats? (?:analyst )?(?:estimates|expectations|forecasts|consensus)', 1.4], ['tops? (?:estimates|expectations|forecasts)', 1.3],
  ['better[- ]than[- ]expected', 1.3], ['worse[- ]than[- ]expected', -1.3], ['above (?:estimates|expectations)', 1.1],
  ['below (?:estimates|expectations)', -1.1], ['miss(?:es|ed)? (?:analyst )?(?:estimates|expectations|forecasts|consensus)', -1.4],
  ['falls? short', -1.1], ['raises? (?:its |full[- ]year |annual )?(?:guidance|outlook|forecast|target|dividend|price target)', 1.5],
  ['(?:cuts?|lowers?|slashes?) (?:its |full[- ]year |annual )?(?:guidance|outlook|forecast|target|dividend|price target)', -1.5],
  ['profit warning', -1.6], ['record (?:high|revenue|profit|sales|quarter)', 1.1], ['all[- ]time high', 1],
  ['(?:share )?buyback', 0.8], ['share repurchase', 0.8], ['dividend (?:hike|increase)', 0.9], ['price target (?:raised|hike)', 1.1],
  ['rate cuts?', 0.5], ['rate hikes?', -0.6], ['interest rates? rise', -0.5], ['soft landing', 0.8], ['hard landing', -1],
  ['trade deal', 0.8], ['trade war', -1], ['cease[- ]?fire', 0.9], ['peace (?:deal|talks|agreement)', 0.7], ['sell[- ]?off', -1.2],
  ['short seller', -1], ['class action', -0.9], ['job cuts', -0.5], ['chapter 11', -2], ['going concern', -1.6],
  ['inflation (?:cools|eases|slows)', 0.8], ['(?:hot|sticky|rising) inflation', -0.8], ['strong demand', 0.8], ['weak demand', -0.9],
  ['top pick', 1], ['buy rating', 1], ['sell rating', -1], ['fda approv\\w*', 1.2], ['wins? (?:contract|deal|order)', 0.9],
  ['market crash', -1.5], ['bear market', -1], ['bull market', 0.8], ['risk[- ]off', -0.8], ['risk[- ]on', 0.6],
  // Français (sans accents)
  ['superieurs? aux attentes', 1.3], ['au[- ]dessus des attentes', 1.2], ['depasse (?:les attentes|le consensus)', 1.3],
  ['bat (?:les attentes|le consensus)', 1.3], ['inferieurs? aux attentes', -1.3], ['en dessous des attentes', -1.2],
  ['sous les attentes', -1.2], ['manque (?:les attentes|le consensus)', -1.2],
  ['releve (?:ses |son |sa )?(?:objectifs?|previsions?|perspectives|guidance|dividende)', 1.5],
  ['(?:abaisse|reduit|revoit a la baisse) (?:ses |son |sa )?(?:objectifs?|previsions?|perspectives|guidance|dividende)', -1.5],
  ['revoit a la hausse', 1.3], ['avertissement sur (?:resultats|benefices)', -1.6], ['plus haut historique', 1.1],
  ['au plus haut', 0.8], ['au plus bas', -0.8], ['rachat d.actions', 0.8], ['dividende en hausse', 0.9],
  ['baisse des taux', 0.5], ['hausse des taux', -0.6], ['cessez[- ]le[- ]feu', 0.9], ['accord commercial', 0.8],
  ['guerre commerciale', -1], ['droits de douane', -0.6], ['plan social', -0.6], ['redressement judiciaire', -1.8],
  ['lanterne rouge', -0.8], ['conseil d.achat', 1], ['a l.achat', 0.9], ['a la vente', -0.9], ['relevement de (?:recommandation|l.objectif)', 1.1],
  ['objectif de cours (?:releve|en hausse)', 1.1], ['objectif de cours (?:abaisse|en baisse)', -1.1], ['inflation (?:ralentit|recule)', 0.8],
];

const WORDS: Entry[] = [
  // Anglais : hausse
  ['surg(?:e|es|ed|ing)!', 1.5], ['soar', 1.5], ['skyrocket', 1.6], ['jump', 1], ['rall(?:y|ies|ied|ying)', 1], ['climb', 0.8], ['gains?', 0.5],
  ['ris(?:e|es|ing)', 0.5], ['rose!', 0.5], ['rebound', 0.8], ['recover', 0.6], ['upgrad', 1.5], ['outperform', 1], ['overweight', 0.8],
  ['bullish', 1], ['upbeat', 1], ['optimis', 0.8], ['strong', 0.5], ['robust', 0.6], ['boost', 0.7], ['beat', 0.8], ['exceed', 1],
  ['breakthrough', 1], ['partnership', 0.4], ['expand', 0.4], ['accelerat', 0.5], ['profitab', 0.4], ['growth', 0.3], ['wins?!', 0.5],
  ['approv', 0.7], ['record', 0.5], ['high(?:s|er)?!', 0.3], ['confidence', 0.5], ['stimulus', 0.5],
  // Anglais : baisse
  ['plung', -1.5], ['plummet', -1.5], ['tumbl', -1.2], ['sink', -1], ['sank', -1], ['slump', -1.2], ['crash', -1.5], ['drops?', -0.7],
  ['dropp', -0.7], ['fall(?:s|ing)?', -0.6], ['fell', -0.6], ['slid', -0.7], ['slides?', -0.7], ['declin', -0.6], ['downgrad', -1.5],
  ['underperform', -1], ['underweight', -0.8], ['bearish', -1], ['miss(?:es|ed|ing)?!', -0.8], ['disappoint', -1], ['warn(?:s|ed|ing|ings)?!', -1],
  ['weak', -0.7], ['sluggish', -0.7], ['lawsuit', -0.8], ['sues?!', -0.8], ['sued!', -0.8], ['probe', -0.8], ['investigat', -0.7],
  ['fined!', -0.8], ['fraud', -1.5], ['scandal', -1.2], ['recall', -0.8], ['layoff', -0.6], ['bankrupt', -2], ['default', -1],
  ['loss(?:es)?', -0.5], ['slowdown', -0.7], ['recession', -1.2], ['wars?!', -0.8], ['tariff', -0.6], ['sanction', -0.6], ['crisis', -1],
  ['fears?', -0.7], ['worr', -0.6], ['concern(?:s|ed)?!', -0.5], ['headwind', -0.6], ['halt', -0.6], ['delay', -0.5], ['resign', -0.5],
  ['turmoil', -1], ['shutdown', -0.6], ['volatil', -0.3], ['uncertain', -0.5], ['downturn', -0.9], ['lows?!', -0.3], ['cuts?!', -0.4],
  ['tension', -0.5], ['escalat', -0.8], ['selloff', -1.2], ['slash', -1.1], ['plunge', -1.5],
  // Français : hausse
  ['hausse', 0.6], ['bondi', 1.2], ['envol', 1.5], ['flamb', 1.2], ['grimp', 0.8], ['progress', 0.6], ['rebond', 0.8],
  ['record', 0.5], ['releve', 0.9], ['relevement', 1], ['optimis', 0.8], ['solide', 0.6], ['robuste', 0.6], ['croissance', 0.3],
  ['remport', 0.8], ['surperform', 1], ['embellie', 0.8], ['benefici', 0.3], ['renforce', 0.4], ['accelere', 0.5], ['succes(?:s|sful)?!', 0.7],
  ['dynamique', 0.4], ['contrat', 0.3], ['approbation', 0.7], ['feu vert', 0.8], ['autorisation', 0.5],
  // Français : baisse
  ['baisse', -0.6], ['chute', -1.2], ['plong', -1.5], ['degringol', -1.5], ['recul', -0.6], ['effondr', -1.5], ['decroch', -1],
  ['cede', -0.5], ['abaisse', -1.2], ['avertissement', -1.2], ['decevant', -1], ['decoit', -1], ['deception', -1], ['degrad', -1.2],
  ['pertes?', -0.5], ['deficit', -0.5], ['enquete', -0.8], ['plainte', -0.6], ['amendes?!', -0.8], ['fraude', -1.5], ['scandale', -1.2],
  ['licenci', -0.5], ['faillite', -2], ['guerre', -0.8], ['sanction', -0.6], ['recession', -1.2], ['crise', -1], ['inquiet', -0.6],
  ['crainte', -0.7], ['tension', -0.5], ['ralenti', -0.7], ['greve', -0.4], ['sous[- ]perform', -1], ['repli(?:e|ent)?!', -0.6], ['decote', -0.3],
  ['menace', -0.6], ['incertitude', -0.5], ['risque', -0.3], ['alerte', -0.7], ['suppressions?', -0.5], ['taxe', -0.3],
];

const NEGATION = /\b(not|no|never|without|fails? to|pas|sans|aucun|aucune|jamais|ni)\s+(?:\S+\s+){0,2}$/;

// « ! » final : mot entier (war ≠ warrant) ; sinon toute terminaison est acceptée (plung → plunges, plunged…).
const compile = (list: Entry[]) =>
  list.map(([p, w]) => ({ re: new RegExp(p.endsWith('!') ? `\\b${p.slice(0, -1)}\\b` : `\\b${p}\\w*`, 'g'), w }));
const PHRASE_RES = compile(PHRASES);
const WORD_RES = compile(WORDS);

export function normalize(text: string): string {
  return ` ${text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, "'").replace(/[^a-z0-9%'+\- ]+/g, ' ').replace(/\s+/g, ' ')} `;
}

/** Note d'un titre, de −1 (très négatif) à +1 (très positif). */
export function scoreHeadline(title: string): { score: number; hits: string[] } {
  let text = normalize(title);
  let sum = 0;
  const hits: string[] = [];
  for (const { re, w } of [...PHRASE_RES, ...WORD_RES]) {
    text = text.replace(re, (match: string, ...args: unknown[]) => {
      const at = args.find(a => typeof a === 'number') as number;
      const negated = NEGATION.test(text.slice(Math.max(0, at - 30), at));
      sum += negated ? -w * 0.5 : w;
      hits.push(negated ? `pas ${match.trim()}` : match.trim());
      return ' '.repeat(match.length);
    });
  }
  return { score: Math.tanh(sum / 1.5), hits };
}

/**
 * Sentiment agrégé d'une liste de titres. Les plus récents pèsent davantage (demi-vie en heures) ;
 * il faut au moins `minScored` titres non neutres pour conclure.
 */
export function summarize(list: NewsHeadline[], halfLifeHours = 48, nowSec = Date.now() / 1000, minScored = 3): SentimentSummary {
  const items = list.map(n => ({ ...n, ...scoreHeadline(n.title) }));
  let num = 0, den = 0;
  for (const n of items) {
    const age = n.time ? Math.max(0, (nowSec - n.time) / 3600) : 7 * 24;
    const w = Math.pow(0.5, age / halfLifeHours) * (Math.abs(n.score) < 0.05 ? 0.5 : 1);
    num += w * n.score;
    den += w;
  }
  const positive = items.filter(n => n.score >= 0.05).length;
  const negative = items.filter(n => n.score <= -0.05).length;
  // Un flux équilibré au mot près reste neutre ; on amplifie l'écart (×2) car la moyenne est tassée par les neutres.
  const score = positive + negative >= minScored && den > 0 ? Math.max(-1, Math.min(1, (num / den) * 2)) : null;
  return {
    score,
    total: items.length,
    positive,
    negative,
    last24h: items.filter(n => n.time && nowSec - n.time < 86400).length,
    items,
  };
}
