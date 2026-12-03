/**
 * Interface bilingue (français / anglais).
 *
 * Le français est la langue source : les gabarits et le code restent écrits en français. En anglais, un traducteur
 * d'affichage (`startDomTranslation`) remplace à la volée les textes et attributs visibles (title, placeholder,
 * aria-label) d'après les dictionnaires de `./en/` :
 *  - clé = texte français tel qu'affiché, espaces regroupés, chaque nombre remplacé par `{n}` ;
 *  - valeur = texte anglais, où les `{n}` reçoivent les nombres dans l'ordre (ou `{0}`, `{1}`… pour les réordonner) ;
 *  - `PATTERNS` traite les textes qui contiennent autre chose que des nombres (noms, libellés composés).
 * Le changement de langue recharge la page : formats de nombres et de dates (LOCALE) fixés une fois pour toutes.
 */
import { EN, EN_PATTERNS } from './en';

export type Lang = 'fr' | 'en';
const KEY = 'fa.lang';

function readLang(): Lang {
  try {
    return localStorage.getItem(KEY) === 'en' ? 'en' : 'fr';
  } catch {
    return 'fr';
  }
}

export const LANG: Lang = readLang();
/** Locale des formats (nombres, dates, graphiques). */
export const LOCALE = LANG === 'en' ? 'en-US' : 'fr-FR';
/** Séparateur décimal des nombres formatés à la main (toFixed). */
export const DECIMAL = LANG === 'en' ? '.' : ',';

export function setLang(lang: Lang): void {
  if (lang === LANG) return;
  try {
    localStorage.setItem(KEY, lang);
  } catch {
    /* stockage indisponible : la langue ne sera pas retenue */
  }
  location.reload();
}

/** Nombres français (1 097,80 · −0,5) ou anglais (1,097.80) : remplacés par {n} dans la clé. */
const NUM = /[+\-−]?\d+(?:[   ]\d{3}(?!\d))*(?:[.,]\d+)*/g;

const norm = (s: string) => s.replace(/\s+/g, ' ').trim();

const dict = new Map<string, string>();
for (const [k, v] of Object.entries(EN)) dict.set(norm(k).replace(NUM, '{n}'), v);

/** Noms propres traduits partout, même au milieu d'un texte (sources d'actualité). */
const SUBSTRINGS: [RegExp, string][] = [[/Google Actualités/g, 'Google News']];

/** Traduit un texte français complet (sans les espaces de bord), ou le renvoie tel quel. */
export function tr(text: string): string {
  if (LANG === 'fr') return text;
  const out = translate(text);
  return SUBSTRINGS.reduce((acc, [re, to]) => acc.replace(re, to), out);
}

function translate(text: string): string {
  const core = norm(text);
  if (!core) return text;
  const nums = core.match(NUM) ?? [];
  const hit = dict.get(core.replace(NUM, '{n}'));
  if (hit !== undefined) {
    let i = 0;
    return hit.replace(/\{(n|\d+)\}/g, (_, k: string) => (k === 'n' ? nums[i++] : nums[+k]) ?? '');
  }
  for (const [re, fn] of EN_PATTERNS) {
    const m = core.match(re);
    if (m) return fn(m, tr);
  }
  return text;
}

/** Traduit en gardant les espaces de début et de fin (mise en page des nœuds texte). */
function trKeep(text: string): string {
  const out = tr(text);
  if (out === text) return text;
  const lead = text.match(/^\s*/)![0], trail = text.match(/\s*$/)![0];
  return lead + out.trim() + trail;
}

const ATTRS = ['title', 'placeholder', 'aria-label', 'alt'];
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'PRE']);

/** Dernière valeur posée par le traducteur, pour ne pas retraduire sa propre écriture. */
const written = new WeakMap<Node, string>();
const writtenAttr = new WeakMap<Element, Map<string, string>>();

function skipped(el: Element | null): boolean {
  for (let e = el; e; e = e.parentElement) {
    if (SKIP.has(e.tagName) || e.getAttribute('translate') === 'no' || (e as HTMLElement).isContentEditable) return true;
  }
  return false;
}

function doText(node: Text): void {
  const v = node.nodeValue ?? '';
  if (written.get(node) === v || !/[A-Za-zÀ-ÿ]/.test(v) || skipped(node.parentElement)) return;
  const out = trKeep(v);
  if (out !== v) {
    written.set(node, out);
    node.nodeValue = out;
  }
}

function doAttr(el: Element, name: string): void {
  const v = el.getAttribute(name);
  if (!v) return;
  let m = writtenAttr.get(el);
  if (m?.get(name) === v) return;
  const out = tr(v);
  if (out !== v) {
    if (!m) writtenAttr.set(el, (m = new Map()));
    m.set(name, out);
    el.setAttribute(name, out);
  }
}

function walk(root: Node): void {
  if (root.nodeType === Node.TEXT_NODE) return doText(root as Text);
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  const el = root as Element;
  if (skipped(el)) return;
  for (const a of ATTRS) doAttr(el, a);
  const tw = document.createTreeWalker(el, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) {
    if (n.nodeType === Node.TEXT_NODE) doText(n as Text);
    else if (!SKIP.has((n as Element).tagName)) for (const a of ATTRS) doAttr(n as Element, a);
  }
}

/** Lance la traduction de l'affichage (anglais seulement) : page actuelle puis chaque mise à jour du DOM. */
export function startDomTranslation(): void {
  if (LANG === 'fr' || typeof MutationObserver === 'undefined') return;
  document.documentElement.lang = 'en';
  document.title = tr(document.title);
  walk(document.body);
  new MutationObserver(records => {
    for (const r of records) {
      if (r.type === 'characterData') doText(r.target as Text);
      else if (r.type === 'attributes') doAttr(r.target as Element, r.attributeName!);
      else r.addedNodes.forEach(walk);
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}
