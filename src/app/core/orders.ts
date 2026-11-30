import { Order, OrderKind, uid } from './models';

export const ORDER_LABELS: Record<OrderKind, string> = {
  STOP_LOSS: 'Stop loss',
  TAKE_PROFIT: 'Objectif (take profit)',
  TRAILING_STOP: 'Stop suiveur',
  BUY_LIMIT: 'Achat à cours limité',
  BUY_STOP: 'Achat sur cassure (stop)',
  ALERT_ABOVE: 'Alerte au-dessus',
  ALERT_BELOW: 'Alerte en dessous',
};

/** Ordres de vente : ils réduisent une position existante. */
export const isExit = (k: OrderKind) => k === 'STOP_LOSS' || k === 'TAKE_PROFIT' || k === 'TRAILING_STOP';
export const isAlert = (k: OrderKind) => k === 'ALERT_ABOVE' || k === 'ALERT_BELOW';
/** Sens du déclenchement : vers le bas (stop, limite d'achat, alerte basse) ou vers le haut. */
export const triggersBelow = (k: OrderKind) => k === 'STOP_LOSS' || k === 'TRAILING_STOP' || k === 'BUY_LIMIT' || k === 'ALERT_BELOW';

/** Stop courant d'un stop suiveur pour un plus haut donné. */
export function trailingStop(order: Pick<Order, 'trailPct' | 'trailAmount'>, high: number): number {
  if (order.trailAmount && order.trailAmount > 0) return high - order.trailAmount;
  return high * (1 - (order.trailPct ?? 0) / 100);
}

export interface Tick {
  price: number;
  /** Plus haut / plus bas depuis le dernier contrôle (sinon le prix). */
  high?: number;
  low?: number;
}

/**
 * Fait évoluer un ordre actif avec un nouveau cours. Renvoie un nouvel objet si l'ordre change
 * (stop suiveur remonté ou déclenchement), sinon l'ordre d'origine.
 */
export function evaluateOrder(order: Order, tick: Tick, now = new Date()): Order {
  if (order.status !== 'ACTIVE' || !(tick.price > 0)) return order;
  const high = Math.max(tick.high ?? tick.price, tick.price);
  const low = Math.min(tick.low ?? tick.price, tick.price);
  let next = order;

  if (order.kind === 'TRAILING_STOP') {
    const hw = Math.max(order.highWater ?? high, high);
    const stop = Math.max(order.trigger, trailingStop(order, hw));
    if (hw !== order.highWater || stop !== order.trigger) next = { ...order, highWater: hw, trigger: stop };
  }

  const hit = triggersBelow(next.kind) ? low <= next.trigger : high >= next.trigger;
  if (!hit) return next;
  return { ...next, status: 'TRIGGERED', triggeredAt: now.toISOString(), triggeredPrice: tick.price };
}

/** Écart entre le cours et le seuil, en % (positif = encore à distance). */
export function distancePct(order: Order, price: number): number {
  if (!(price > 0)) return NaN;
  return triggersBelow(order.kind) ? ((price - order.trigger) / price) * 100 : ((order.trigger - price) / price) * 100;
}

/**
 * Applique un lot de cours à tous les ordres : déclenchements, annulation des autres ordres d'un groupe OCO
 * déclenché, expiration des ordres « jour » créés un jour précédent.
 */
export function applyTicks(orders: Order[], ticks: Record<string, Tick>, now = new Date()): { orders: Order[]; triggered: Order[] } {
  const today = localDay(now);
  const triggered: Order[] = [];
  let next = orders.map(o => {
    if (o.status !== 'ACTIVE') return o;
    if (o.validity === 'DAY' && localDay(new Date(o.createdAt)) !== today) return { ...o, status: 'EXPIRED' as const };
    const tick = ticks[o.symbol];
    if (!tick) return o;
    const e = evaluateOrder(o, tick, now);
    if (e.status === 'TRIGGERED') triggered.push(e);
    return e;
  });
  const firedGroups = new Set(triggered.map(o => o.ocoGroup).filter(Boolean));
  if (firedGroups.size) {
    next = next.map(o => (o.status === 'ACTIVE' && o.ocoGroup && firedGroups.has(o.ocoGroup) ? { ...o, status: 'CANCELLED' as const } : o));
  }
  return { orders: next, triggered };
}

/**
 * Ordres de sortie d'une nouvelle position : stop (fixe ou suiveur) et objectif, liés en OCO
 * (l'exécution de l'un annule l'autre).
 */
export function exitOrders(
  symbol: string,
  qty: number,
  stop: number | undefined,
  target: number | undefined,
  validity: Order['validity'],
  trail?: { pct?: number; amount?: number; high: number },
  now = new Date(),
): Order[] {
  const group = stop && target ? uid() : undefined;
  const base = { symbol, qty, validity, status: 'ACTIVE' as const, createdAt: now.toISOString(), ocoGroup: group };
  const out: Order[] = [];
  if (stop && stop > 0) {
    out.push(
      trail
        ? { ...base, id: uid(), kind: 'TRAILING_STOP', trigger: stop, trailPct: trail.pct, trailAmount: trail.amount, highWater: trail.high }
        : { ...base, id: uid(), kind: 'STOP_LOSS', trigger: stop },
    );
  }
  if (target && target > 0) out.push({ ...base, id: uid(), kind: 'TAKE_PROFIT', trigger: target });
  return out;
}

export const localDay = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
