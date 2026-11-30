import { mergeWatchlist, parseWatchlist, toTradingView, tvToYahoo, watchSymbols, yahooToTv } from './watchlist';

describe('favoris : correspondance TradingView ↔ Yahoo', () => {
  it('convertit places, indices, change et crypto', () => {
    expect(tvToYahoo('EURONEXT:MC')).toBe('MC.PA');
    expect(tvToYahoo('XETR:SAP')).toBe('SAP.DE');
    expect(tvToYahoo('NASDAQ:AAPL')).toBe('AAPL');
    expect(tvToYahoo('NYSE:BRK.B')).toBe('BRK-B');
    expect(tvToYahoo('TVC:VIX')).toBe('^VIX');
    expect(tvToYahoo('SP:SPX')).toBe('^GSPC');
    expect(tvToYahoo('NASDAQ:NDX')).toBe('^NDX');
    expect(tvToYahoo('TVC:DEU40')).toBe('^GDAXI');
    expect(tvToYahoo('FX:EURUSD')).toBe('EURUSD=X');
    expect(tvToYahoo('BINANCE:BTCUSDT')).toBe('BTC-USD');
    expect(tvToYahoo('MC.PA')).toBe('MC.PA');
    expect(tvToYahoo('^FCHI')).toBe('^FCHI');
    expect(tvToYahoo('UNKNOWNX:FOO')).toBeNull();
  });

  it('exporte vers TradingView', () => {
    expect(yahooToTv('MC.PA')).toBe('EURONEXT:MC');
    expect(yahooToTv('AAPL', 'NasdaqGS')).toBe('NASDAQ:AAPL');
    expect(yahooToTv('SPY', 'NYSEArca')).toBe('AMEX:SPY');
    expect(yahooToTv('^VIX')).toBe('TVC:VIX');
    expect(yahooToTv('BRK-B', 'NYSE')).toBe('NYSE:BRK.B');
    expect(toTradingView(['###Indices', '^VIX', '###Actions', 'MC.PA'], {})).toBe('###Indices,TVC:VIX,###Actions,EURONEXT:MC');
  });
});

describe('favoris : import', () => {
  it('lit un export TradingView avec sections', () => {
    const e = parseWatchlist('###INDICES,TVC:VIX,SP:SPX,###ACTIONS,EURONEXT:MC,NASDAQ:AAPL,EURONEXT:MC');
    expect(e.map(x => (x.kind === 'section' ? '#' + x.name : x.yahoo))).toEqual(['#INDICES', '^VIX', '^GSPC', '#ACTIONS', 'MC.PA', 'AAPL']);
  });

  it('lit un CSV avec colonnes symbole et section', () => {
    const e = parseWatchlist('section;symbole;nom\nETF;CW8.PA;Amundi World\nETF;QQQ;Invesco\nActions;AIR.PA;Airbus');
    expect(e.map(x => (x.kind === 'section' ? '#' + x.name : x.yahoo))).toEqual(['#ETF', 'CW8.PA', 'QQQ', '#Actions', 'AIR.PA']);
  });

  it('lit une liste simple', () => {
    expect(parseWatchlist('MC.PA\nAAPL\n\n^VIX').map(x => x.kind === 'symbol' && x.yahoo)).toEqual(['MC.PA', 'AAPL', '^VIX']);
  });

  it('fusionne en réutilisant les sections existantes', () => {
    const merged = mergeWatchlist(['###ETF', 'QQQ', '###Actions', 'MC.PA'], ['###ETF', 'CW8.PA', 'QQQ', 'TSLA']);
    expect(merged).toEqual(['###ETF', 'QQQ', 'CW8.PA', 'TSLA', '###Actions', 'MC.PA']);
    expect(watchSymbols(merged)).toHaveLength(4);
  });
});
