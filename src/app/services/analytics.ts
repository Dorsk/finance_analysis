import { init, trackEvent } from '@aptabase/web';
import { LANG } from '../i18n/i18n';

/** Clé de l'application Aptabase (région UE) : publique par nature, elle figure dans le code du site. */
const APP_KEY = 'A-EU-4777362939';

/**
 * Mesure d'audience anonyme (Aptabase : sans cookie ni identifiant personnel), active seulement sur le site en ligne :
 * jamais en local (npm run dev, réseau privé). Seuls les noms de pages partent, jamais le portefeuille ni les symboles.
 */
const LOCAL_HOST = /^(localhost|127\.|\[?::1\]?$|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)|\.local$/;
const enabled = typeof location !== 'undefined' && !!location.hostname && !LOCAL_HOST.test(location.hostname);

/** Ouverture du site : Aptabase en déduit sessions et visiteurs. */
export function trackStart(): void {
  if (!enabled) return;
  init(APP_KEY);
  void trackEvent('app_started', { lang: LANG }).catch(() => undefined);
}

/** Page vue, sans le symbole consulté (/trading/AAPL → /trading/:symbol). */
export function trackPage(url: string): void {
  if (!enabled) return;
  const page = url.split(/[?#]/)[0].replace(/^\/trading\/.+/, '/trading/:symbol') || '/';
  void trackEvent('page_view', { page, lang: LANG }).catch(() => undefined);
}
