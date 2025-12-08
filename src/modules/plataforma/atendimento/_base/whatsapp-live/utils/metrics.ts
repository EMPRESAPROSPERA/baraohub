import { debug } from '@/core/modules/debug-control';

type Source = 'cache' | 'network';

interface SelectionMark {
  startMs: number;
  firstPaintMs?: number;
  source?: Source;
}

const marks = new Map<string, SelectionMark>();
const counters = {
  cacheHits: 0,
  networkFetches: 0,
};

export function metricsStartSelection(key: string) {
  marks.set(key, { startMs: performance.now() });
}

export function metricsFirstPaint(key: string, source: Source) {
  const m = marks.get(key) || { startMs: performance.now() };
  if (m.firstPaintMs !== undefined) return; // already recorded
  m.firstPaintMs = performance.now();
  m.source = source;
  marks.set(key, m);
  const tti = Math.round((m.firstPaintMs - m.startMs));
  
  debug.media('📊 Métricas de performance', { 
    tti, 
    source, 
    key,
    unit: 'ms'
  });
}

export function metricsRecordCacheHit() {
  counters.cacheHits += 1;
}

export function metricsRecordNetworkFetch() {
  counters.networkFetches += 1;
}

export function metricsSummary() {
  const total = counters.cacheHits + counters.networkFetches;
  const hitRate = total > 0 ? Math.round((counters.cacheHits / total) * 100) : 0;
  return { ...counters, total, hitRate };
}


