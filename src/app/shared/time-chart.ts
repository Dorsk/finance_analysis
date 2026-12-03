import { LOCALE } from '../i18n/i18n';
import { Component, ElementRef, OnDestroy, afterNextRender, effect, input, signal, untracked, viewChild } from '@angular/core';
import {
  AreaSeries, ColorType, CrosshairMode, HistogramSeries, IChartApi, ISeriesApi, LineSeries, LineStyle, SeriesType, Time,
  createChart,
} from 'lightweight-charts';
import { fmtMoney } from './format';

export interface TimeSeries {
  name: string;
  color: string;
  type: 'line' | 'area' | 'histogram';
  dashed?: boolean;
  /** Jour AAAA-MM-JJ ; `color` facultatif par point (histogramme). */
  points: { day: string; value: number; color?: string }[];
}

const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/**
 * Graphique temporel journalier (montants en euros). En mode empilé, chaque série est tracée
 * sur le cumul des précédentes, mais la légende affiche la valeur propre de chaque série.
 */
@Component({
  selector: 'fa-time-chart',
  template: `
    <div class="legend">
      <span class="faint">{{ day() }}</span>
      @for (l of legend(); track l.name) {
        <span class="item"><i [style.background]="l.color"></i>{{ l.name }} <b>{{ l.value }}</b></span>
      }
      @if (stacked() && legend().length > 1) { <span class="item">Total <b>{{ total() }}</b></span> }
    </div>
    <div #host [style.height.px]="height()"></div>
  `,
  styles: `
    :host { display: block; }
    .legend { display: flex; flex-wrap: wrap; gap: 4px 14px; font: 12px var(--f-mono); color: var(--ink-dim); min-height: 20px; margin-bottom: 6px; }
    .legend b { color: var(--ink); font-weight: 600; }
    .item { display: inline-flex; align-items: center; gap: 5px; }
    .item i { width: 10px; height: 10px; border-radius: 2px; display: inline-block; }
  `,
})
export class TimeChart implements OnDestroy {
  readonly series = input.required<TimeSeries[]>();
  readonly stacked = input(false);
  readonly height = input(320);
  /** Devise des montants (axe et légende). */
  readonly currency = input('EUR');
  private readonly host = viewChild.required<ElementRef<HTMLDivElement>>('host');
  protected readonly legend = signal<{ name: string; color: string; value: string }[]>([]);
  protected readonly day = signal('');
  protected readonly total = signal('');
  private chart: IChartApi | null = null;
  private drawn: ISeriesApi<SeriesType>[] = [];

  constructor() {
    afterNextRender(() => {
      this.chart = createChart(this.host().nativeElement, {
        autoSize: true,
        layout: { background: { type: ColorType.Solid, color: css('--hull') }, textColor: css('--ink-dim'), fontFamily: css('--f-mono'), fontSize: 11 },
        grid: { vertLines: { visible: false }, horzLines: { color: '#1d2a5260' } },
        crosshair: { mode: CrosshairMode.Magnet },
        rightPriceScale: { borderColor: css('--rule-strong') },
        timeScale: { borderColor: css('--rule-strong') },
        localization: { locale: LOCALE, priceFormatter: (p: number) => fmtMoney(p, this.currency(), false, 0) },
      });
      this.chart.subscribeCrosshairMove(p => this.updateLegend(p.time as string | undefined));
      this.render();
    });
    effect(() => {
      this.series(); this.stacked();
      untracked(() => this.render());
    });
  }

  private render(): void {
    const chart = this.chart;
    if (!chart) return;
    for (const s of this.drawn) chart.removeSeries(s);
    this.drawn = [];
    const list = this.series();
    // Empilement : série k tracée à la somme des séries 0..k, dessinée de la plus haute à la plus basse.
    const plotted = this.stacked() ? cumulate(list) : list;
    const order = this.stacked() ? [...plotted].reverse() : plotted;
    for (const s of order) {
      const data = s.points.map(p => ({ time: p.day as Time, value: p.value, ...(p.color ? { color: p.color } : {}) }));
      let api: ISeriesApi<SeriesType>;
      if (s.type === 'histogram') {
        api = chart.addSeries(HistogramSeries, { color: s.color, priceLineVisible: false, lastValueVisible: false });
      } else if (s.type === 'area') {
        api = chart.addSeries(AreaSeries, {
          lineColor: s.color, lineWidth: 2, priceLineVisible: false, lastValueVisible: false,
          topColor: this.stacked() ? s.color : s.color + '55', bottomColor: this.stacked() ? s.color : s.color + '05',
        });
      } else {
        api = chart.addSeries(LineSeries, { color: s.color, lineWidth: 2, lineStyle: s.dashed ? LineStyle.Dashed : LineStyle.Solid, priceLineVisible: false, lastValueVisible: false });
      }
      api.setData(data);
      this.drawn.push(api);
    }
    chart.timeScale().fitContent();
    this.updateLegend(undefined);
  }

  private updateLegend(day: string | undefined): void {
    const list = this.series();
    const pick = (s: TimeSeries) => (day ? s.points.find(p => p.day === day) : s.points.at(-1));
    const shownDay = day ?? list.find(s => s.points.length)?.points.at(-1)?.day ?? '';
    this.day.set(shownDay ? new Date(shownDay + 'T12:00').toLocaleDateString(LOCALE) : '');
    let total = 0;
    this.legend.set(list.map(s => {
      const v = pick(s)?.value;
      total += v ?? 0;
      return { name: s.name, color: s.color, value: v === undefined ? '—' : fmtMoney(v, this.currency(), s.type === 'histogram') };
    }));
    this.total.set(fmtMoney(total, this.currency()));
  }

  ngOnDestroy(): void {
    this.chart?.remove();
    this.chart = null;
  }
}

function cumulate(list: TimeSeries[]): TimeSeries[] {
  const acc = new Map<string, number>();
  return list.map(s => ({
    ...s,
    points: s.points.map(p => {
      const v = (acc.get(p.day) ?? 0) + p.value;
      acc.set(p.day, v);
      return { ...p, value: v };
    }),
  }));
}
