import { LANG, LOCALE, tr } from '../i18n/i18n';
import { Component, ElementRef, OnDestroy, afterNextRender, effect, input, signal, untracked, viewChild } from '@angular/core';
import {
  CandlestickSeries, ColorType, CrosshairMode, HistogramSeries, IChartApi, IPriceLine, ISeriesApi, ISeriesMarkersPluginApi, Logical,
  LineSeries, LineStyle, PriceScaleMode, SeriesType, Time, UTCTimestamp, createChart, createSeriesMarkers,
} from 'lightweight-charts';
import { Candle, bollinger, ema, macd, rsi, sma, vwap } from '../core/indicators';
import { fmtNum, priceDecimals } from './format';

export interface ChartLine {
  price: number;
  title: string;
  color: string;
  dashed?: boolean;
}

export interface ChartMarker {
  /** Horodatage Unix (s). */
  t: number;
  side: 'BUY' | 'SELL';
  text: string;
}

/** Échelle de prix : cours, variation en % depuis la première bougie visible, logarithmique. */
export type PriceScale = 'price' | 'pct' | 'log';

export interface Overlays {
  ema9: boolean;
  ema21: boolean;
  sma50: boolean;
  sma200: boolean;
  bb: boolean;
  vwap: boolean;
  volume: boolean;
  rsi: boolean;
  macd: boolean;
}

const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

interface LegendItem { label: string; color: string; value: string; }

/** Graphique en chandeliers avec indicateurs, niveaux (PRU, stops, objectifs) et marqueurs d'exécution. */
@Component({
  selector: 'fa-candle-chart',
  template: `
    <div class="legend" aria-live="off">
      @if (ohlc(); as o) {
        <span class="ohlc">O <b>{{ o.o }}</b> H <b>{{ o.h }}</b> {{ lowLetter }} <b>{{ o.l }}</b> C <b [class.pos]="o.up" [class.neg]="!o.up">{{ o.c }}</b> <span class="faint">{{ o.time }}</span></span>
      }
      @if (change(); as ch) {
        <span class="item"><b [class.pos]="ch.pct > 0" [class.neg]="ch.pct < 0">{{ ch.pct > 0 ? '+' : '' }}{{ fmtPct(ch.pct) }}</b> <span class="faint">depuis {{ ch.since }}</span></span>
      }
      @for (l of legend(); track l.label) {
        <span class="item"><i [style.background]="l.color"></i>{{ l.label }} <b>{{ l.value }}</b></span>
      }
    </div>
    <div #host class="host" [style.height.px]="height()"></div>
  `,
  styles: `
    :host { display: block; position: relative; }
    .legend { display: flex; flex-wrap: wrap; gap: 4px 14px; font: 12px var(--f-mono); color: var(--ink-dim); min-height: 20px; margin-bottom: 6px; }
    .legend b { color: var(--ink); font-weight: 600; }
    .legend b.pos { color: var(--up); } .legend b.neg { color: var(--down); }
    .item { display: inline-flex; align-items: center; gap: 5px; }
    .item i { width: 12px; height: 3px; border-radius: 2px; display: inline-block; }
    .host { width: 100%; }
  `,
})
export class CandleChart implements OnDestroy {
  readonly candles = input.required<Candle[]>();
  /** Identifie la série affichée : le zoom est conservé tant qu'elle ne change pas. */
  readonly key = input('');
  readonly intraday = input(true);
  /** Afficher toute la plage chargée (période) plutôt que les 160 dernières bougies. */
  readonly fit = input(false);
  readonly scale = input<PriceScale>('price');
  readonly overlays = input<Overlays>({ ema9: true, ema21: true, sma50: false, sma200: false, bb: false, vwap: true, volume: true, rsi: true, macd: false });
  readonly lines = input<ChartLine[]>([]);
  readonly markers = input<ChartMarker[]>([]);
  readonly timeZone = input('Europe/Paris');
  readonly height = input(520);

  private readonly host = viewChild.required<ElementRef<HTMLDivElement>>('host');
  /** Initiale du plus bas : B (bas) en français, L (low) en anglais. */
  protected readonly lowLetter = LANG === 'en' ? 'L' : 'B';
  protected readonly legend = signal<LegendItem[]>([]);
  protected readonly ohlc = signal<{ o: string; h: string; l: string; c: string; up: boolean; time: string } | null>(null);
  /** Échelle en % : variation de la bougie survolée depuis la première bougie visible. */
  protected readonly change = signal<{ pct: number; since: string } | null>(null);
  private hovered: number | undefined;
  private chart: IChartApi | null = null;
  private series: ISeriesApi<SeriesType>[] = [];
  private main: ISeriesApi<'Candlestick'> | null = null;
  private markersApi: ISeriesMarkersPluginApi<Time> | null = null;
  private priceLines: IPriceLine[] = [];
  /** Recalcul des données de chaque série, sans reconstruire le graphique. */
  private updaters: ((candles: Candle[], time: UTCTimestamp[]) => void)[] = [];
  private structure = '';
  private lastKey = '';
  private lastLength = 0;

  constructor() {
    afterNextRender(() => {
      const el = this.host().nativeElement;
      this.chart = createChart(el, {
        autoSize: true,
        layout: {
          background: { type: ColorType.Solid, color: css('--hull') || '#0d1630' },
          textColor: css('--ink-dim') || '#96a3c8',
          fontFamily: css('--f-mono') || 'monospace',
          fontSize: 11,
          panes: { separatorColor: css('--rule-strong'), separatorHoverColor: css('--rule-strong'), enableResize: true },
        },
        grid: { vertLines: { color: '#1d2a5240' }, horzLines: { color: '#1d2a5260' } },
        crosshair: { mode: CrosshairMode.Normal },
        rightPriceScale: { borderColor: css('--rule-strong') },
        timeScale: { borderColor: css('--rule-strong'), rightOffset: 4 },
        localization: {
          locale: LOCALE,
          priceFormatter: (p: number) => fmtNum(p, priceDecimals(p)),
          percentageFormatter: (p: number) => `${p > 0 ? '+' : ''}${fmtNum(p, 2)} %`,
        },
      });
      this.chart.subscribeCrosshairMove(param => this.onCrosshair(param.time as number | undefined));
      // En %, la référence est la première bougie visible : la légende suit le défilement.
      this.chart.timeScale().subscribeVisibleLogicalRangeChange(() => this.scale() === 'pct' && this.onCrosshair(this.hovered));
      this.sync();
    });
    // Données et structure (indicateurs, unité de temps, valeur).
    effect(() => {
      this.candles(); this.overlays(); this.intraday(); this.key(); this.timeZone(); this.fit();
      untracked(() => this.sync());
    });
    // Niveaux et marqueurs : mis à jour seuls, sans toucher aux séries (ils changent à chaque relevé de cours).
    effect(() => {
      this.scale();
      untracked(() => {
        this.applyScale();
        this.onCrosshair(this.hovered);
      });
    });
    effect(() => {
      this.lines();
      untracked(() => this.applyLines());
    });
    effect(() => {
      this.markers();
      untracked(() => this.applyMarkers());
    });
  }

  /** Les horodatages sont décalés pour afficher l'heure locale (lightweight-charts affiche en UTC). */
  private shift = (t: number): UTCTimestamp => (t - new Date(t * 1000).getTimezoneOffset() * 60) as UTCTimestamp;

  /**
   * Reconstruit les séries seulement si les indicateurs, l'unité de temps ou la valeur changent ;
   * sinon (rafraîchissement des bougies), met à jour leurs données en place.
   */
  private sync(): void {
    const chart = this.chart;
    if (!chart) return;
    const candles = this.candles();
    const time = candles.map(c => this.shift(c.t));
    const structure = JSON.stringify([this.overlays(), this.intraday(), this.key(), this.timeZone()]);
    const sameSeries = this.key() === this.lastKey;
    let range = sameSeries ? chart.timeScale().getVisibleLogicalRange() : null;
    // Vue calée sur la dernière bougie : elle suit les nouvelles bougies.
    if (range && candles.length > this.lastLength && range.to >= this.lastLength - 2) {
      const d = candles.length - this.lastLength;
      range = { from: (range.from + d) as Logical, to: (range.to + d) as Logical };
    }
    if (structure !== this.structure) {
      this.build();
      this.structure = structure;
      this.applyLines();
    }
    for (const u of this.updaters) u(candles, time);
    this.applyMarkers();
    this.lastKey = this.key();
    this.lastLength = candles.length;
    this.onCrosshair(undefined);
    if (range) chart.timeScale().setVisibleLogicalRange(range);
    else if (this.fit()) chart.timeScale().fitContent();
    else if (candles.length > 160) chart.timeScale().setVisibleLogicalRange({ from: candles.length - 160, to: candles.length + 4 });
    else chart.timeScale().fitContent();
  }

  private build(): void {
    const chart = this.chart!;
    for (const s of this.series) chart.removeSeries(s);
    this.series = [];
    this.updaters = [];
    this.priceLines = [];
    this.markersApi = null;
    while (chart.panes().length > 1) chart.removePane(chart.panes().length - 1);

    const ov = this.overlays();
    const up = css('--up'), down = css('--down');
    chart.applyOptions({ timeScale: { timeVisible: this.intraday(), secondsVisible: false } });
    this.applyScale();

    const main = chart.addSeries(CandlestickSeries, {
      upColor: up, downColor: down, borderUpColor: up, borderDownColor: down, wickUpColor: up, wickDownColor: down,
      priceFormat: { type: 'custom', formatter: (p: number) => fmtNum(p, priceDecimals(p)), minMove: 0.0001 },
    });
    this.main = main;
    this.series.push(main);
    this.updaters.push((candles, time) => main.setData(candles.map((c, i) => ({ time: time[i], open: c.o, high: c.h, low: c.l, close: c.c }))));
    this.markersApi = createSeriesMarkers(main, []);

    const legend: (LegendItem & { data: (number | null)[] })[] = [];
    const toLine = (data: (number | null)[], time: UTCTimestamp[]) => data.flatMap((v, i) => (v === null ? [] : [{ time: time[i], value: v }]));
    const line = (compute: (c: Candle[]) => (number | null)[], color: string, label: string, pane = 0, width: 1 | 2 = 2) => {
      const s = chart.addSeries(LineSeries, { color, lineWidth: width, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false }, pane);
      const entry = { label, color, value: '', data: [] as (number | null)[] };
      legend.push(entry);
      this.series.push(s);
      this.updaters.push((candles, time) => {
        entry.data = compute(candles);
        s.setData(toLine(entry.data, time));
      });
      return s;
    };
    const closes = (c: Candle[]) => c.map(x => x.c);

    if (ov.ema9) line(c => ema(closes(c), 9), css('--s1'), 'EMA 9');
    if (ov.ema21) line(c => ema(closes(c), 21), css('--s2'), 'EMA 21');
    if (ov.sma50) line(c => sma(closes(c), 50), css('--s3'), 'MM 50');
    if (ov.sma200) line(c => sma(closes(c), 200), css('--s4'), 'MM 200');
    if (ov.vwap && this.intraday()) line(c => vwap(c, this.timeZone()), css('--s5'), 'VWAP');
    if (ov.bb) {
      line(c => bollinger(closes(c)).upper, css('--s7'), 'Bollinger +2σ', 0, 1);
      line(c => bollinger(closes(c)).lower, css('--s7'), 'Bollinger −2σ', 0, 1);
    }
    if (ov.volume) {
      const vol = chart.addSeries(HistogramSeries, { priceScaleId: 'vol', priceFormat: { type: 'volume' }, lastValueVisible: false, priceLineVisible: false });
      vol.priceScale().applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
      this.series.push(vol);
      this.updaters.push((candles, time) => vol.setData(candles.map((c, i) => ({ time: time[i], value: c.v, color: (c.c >= c.o ? up : down) + '55' }))));
    }
    let pane = 1;
    if (ov.rsi) {
      const s = line(c => rsi(closes(c)), css('--s7'), 'RSI 14', pane);
      s.createPriceLine({ price: 70, color: css('--rule-strong'), lineStyle: LineStyle.Dashed, lineWidth: 1, axisLabelVisible: false, title: '' });
      s.createPriceLine({ price: 30, color: css('--rule-strong'), lineStyle: LineStyle.Dashed, lineWidth: 1, axisLabelVisible: false, title: '' });
      pane++;
    }
    if (ov.macd) {
      const hist = chart.addSeries(HistogramSeries, { priceLineVisible: false, lastValueVisible: false }, pane);
      this.series.push(hist);
      this.updaters.push((candles, time) => {
        const m = macd(closes(candles));
        hist.setData(m.hist.flatMap((v, i) => (v === null ? [] : [{ time: time[i], value: v, color: (v >= 0 ? up : down) + '99' }])));
      });
      line(c => macd(closes(c)).macd, css('--s1'), 'MACD', pane);
      line(c => macd(closes(c)).signal, css('--s2'), 'Signal', pane);
      pane++;
    }
    // Proportions fixes (et non des hauteurs) : elles ne dérivent pas d'une reconstruction à l'autre.
    chart.panes().forEach((p, i) => p.setStretchFactor(i === 0 ? 3 : 1));
    this.legendData = legend;
  }

  private applyScale(): void {
    const mode = { price: PriceScaleMode.Normal, pct: PriceScaleMode.Percentage, log: PriceScaleMode.Logarithmic }[this.scale()];
    this.chart?.priceScale('right').applyOptions({ mode });
  }

  /** Indice de la première bougie visible (référence de l'échelle en %). */
  private firstVisible(): number {
    const r = this.chart?.timeScale().getVisibleLogicalRange();
    return r ? Math.min(Math.max(0, Math.ceil(r.from)), this.candles().length - 1) : 0;
  }

  private applyLines(): void {
    const main = this.main;
    if (!main) return;
    for (const pl of this.priceLines) main.removePriceLine(pl);
    this.priceLines = this.lines().map(l =>
      main.createPriceLine({
        price: l.price, color: l.color, title: tr(l.title), lineWidth: 1, axisLabelVisible: true,
        lineStyle: l.dashed ? LineStyle.Dashed : LineStyle.Solid,
      }),
    );
  }

  private applyMarkers(): void {
    const candles = this.candles();
    if (!this.markersApi || !candles.length) return;
    const first = candles[0].t;
    const last = candles.at(-1)!.t;
    const marks = this.markers()
      .filter(m => m.t >= first && m.t <= last + 86400)
      .map(m => {
        // Rattache le marqueur à la bougie qui contient l'exécution.
        let idx = candles.findIndex(c => c.t > m.t) - 1;
        if (idx < 0) idx = m.t >= last ? candles.length - 1 : 0;
        return {
          time: this.shift(candles[idx].t) as Time,
          position: m.side === 'BUY' ? ('belowBar' as const) : ('aboveBar' as const),
          shape: m.side === 'BUY' ? ('arrowUp' as const) : ('arrowDown' as const),
          color: m.side === 'BUY' ? css('--cyan') : css('--warn'),
          text: m.text,
        };
      })
      .sort((a, b) => (a.time as number) - (b.time as number));
    this.markersApi.setMarkers(marks);
  }

  private legendData: (LegendItem & { data: (number | null)[] })[] = [];

  private onCrosshair(t: number | undefined): void {
    this.hovered = t;
    const candles = this.candles();
    if (!candles.length) { this.ohlc.set(null); this.legend.set([]); return; }
    let i = candles.length - 1;
    if (t !== undefined) {
      const found = candles.findIndex(c => this.shift(c.t) === t);
      if (found >= 0) i = found;
    }
    const c = candles[i];
    const d = priceDecimals(c.c);
    const date = new Date(c.t * 1000);
    this.ohlc.set({
      o: fmtNum(c.o, d), h: fmtNum(c.h, d), l: fmtNum(c.l, d), c: fmtNum(c.c, d), up: c.c >= c.o,
      time: date.toLocaleString(LOCALE, this.intraday() ? { dateStyle: 'short', timeStyle: 'short' } : { dateStyle: 'medium' }),
    });
    if (this.scale() === 'pct') {
      const ref = candles[this.firstVisible()];
      const since = new Date(ref.t * 1000).toLocaleString(LOCALE, this.intraday() ? { dateStyle: 'short', timeStyle: 'short' } : { dateStyle: 'medium' });
      this.change.set(ref.c ? { pct: (c.c / ref.c - 1) * 100, since } : null);
    } else {
      this.change.set(null);
    }
    this.legend.set(this.legendData.map(l => ({ label: l.label, color: l.color, value: l.data[i] === null || l.data[i] === undefined ? '—' : fmtNum(l.data[i]!, l.label.startsWith('RSI') ? 1 : d) })));
  }

  protected fmtPct(v: number): string {
    return fmtNum(v, 2) + ' %';
  }

  ngOnDestroy(): void {
    this.chart?.remove();
    this.chart = null;
  }
}
