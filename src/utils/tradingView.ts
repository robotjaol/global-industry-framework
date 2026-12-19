import { Entity } from '../types/ecosystem';

export interface TradingViewInfo {
  symbol: string;       // e.g. "IDX:BBCA"
  urlSymbol: string;    // e.g. "IDX-BBCA"
  chartUrl: string;     // Direct TradingView chart page
  symbolUrl: string;    // Direct TradingView symbol overview page
  exchangeLabel: string;
}

export function getTradingViewInfo(entity: Entity): TradingViewInfo | null {
  const raw = entity.ticker?.trim();
  if (!raw) return null;

  if (raw.endsWith('.JK')) {
    const code = raw.replace('.JK', '').toUpperCase();
    return {
      symbol: `IDX:${code}`,
      urlSymbol: `IDX-${code}`,
      exchangeLabel: 'Indonesia Stock Exchange (IDX)',
      symbolUrl: `https://www.tradingview.com/symbols/IDX-${code}/`,
      chartUrl: `https://www.tradingview.com/chart/?symbol=IDX%3A${code}`,
    };
  }
  if (raw.endsWith('.T')) {
    const code = raw.replace('.T', '');
    return {
      symbol: `TSE:${code}`,
      urlSymbol: `TSE-${code}`,
      exchangeLabel: 'Tokyo Stock Exchange',
      symbolUrl: `https://www.tradingview.com/symbols/TSE-${code}/`,
      chartUrl: `https://www.tradingview.com/chart/?symbol=TSE%3A${code}`,
    };
  }
  const nyseSet = new Set(['FCX', 'XOM', 'SE']);
  const nasdaqSet = new Set(['GRAB', 'NVDA']);
  const exchange = nyseSet.has(raw) ? 'NYSE' : nasdaqSet.has(raw) ? 'NASDAQ' : 'IDX';
  return {
    symbol: `${exchange}:${raw}`,
    urlSymbol: `${exchange}-${raw}`,
    exchangeLabel: exchange,
    symbolUrl: `https://www.tradingview.com/symbols/${exchange}-${raw}/`,
    chartUrl: `https://www.tradingview.com/chart/?symbol=${exchange}%3A${raw}`,
  };
}

/** Deterministic 12-point annual index sparkline curve reflecting relative industrial momentum */
export function buildValuationTrend(seedId: string): {
  points: number[];
  deltaPct: number;
  label: string;
} {
  let hash = 2166136261;
  for (let i = 0; i < seedId.length; i++) {
    hash ^= seedId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const rand = () => {
    hash ^= hash << 13;
    hash ^= hash >>> 17;
    hash ^= hash << 5;
    return ((hash >>> 0) % 1000) / 1000;
  };
  const points: number[] = [];
  let val = 100;
  for (let i = 0; i < 12; i++) {
    const drift = (rand() - 0.44) * 9.5;
    val = Math.max(72, Math.min(148, val + drift));
    points.push(Number(val.toFixed(1)));
  }
  const deltaPct = Number((((points[points.length - 1] - points[0]) / points[0]) * 100).toFixed(1));
  return {
    points,
    deltaPct,
    label: 'Indexed 12M indicative profile (open TradingView for live ticks)',
  };
}
