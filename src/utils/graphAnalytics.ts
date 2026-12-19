import { Entity, EntityType, RelationType, Relationship, SectorId, SECTOR_META } from '../types/ecosystem';

export interface EntityMetrics {
  id: string;
  degree: number;
  inDegree: number;
  outDegree: number;
  totalFlowUsdB: number;
  inFlowUsdB: number;
  outFlowUsdB: number;
}

export interface HeadlineSegment {
  key: NonNullable<Relationship['headlineCategory']>;
  label: string;
  valueUsdB: number;
  color: string;
  count: number;
}

export const HEADLINE_CATEGORY_META: Record<
  NonNullable<Relationship['headlineCategory']>,
  { label: string; color: string }
> = {
  state_sovereign: { label: 'Sovereign holdings & state capital', color: '#4f9dff' },
  mining_downstream: { label: 'Nickel, copper & EV downstreaming', color: '#e5322d' },
  energy_transition: { label: 'Oil, gas, LNG & power contracts', color: '#ffc93c' },
  banking_credit: { label: 'Domestic & offshore syndicated debt', color: '#ff5c2b' },
  infra_epc: { label: 'Rail, toll roads, steel & IKN', color: '#e2e2da' },
  fdi_tech_telecom: { label: 'Foreign equity, telecom & AI cloud', color: '#b48cff' },
  conglomerate_supply: { label: 'Auto JVs, agribusiness & retail', color: '#e8ff00' },
};

export function formatUsdB(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '$0';
  if (value >= 1000) return `$${(value / 1000).toFixed(2)}T`;
  if (value >= 100) return `$${value.toFixed(1)}B`;
  if (value >= 10) return `$${value.toFixed(2)}B`;
  if (value >= 1) return `$${value.toFixed(2)}B`;
  return `$${Math.round(value * 1000)}M`;
}

export function computeEntityMetrics(
  entities: Entity[],
  relationships: Relationship[],
): Record<string, EntityMetrics> {
  const map: Record<string, EntityMetrics> = {};
  for (const e of entities) {
    map[e.id] = {
      id: e.id,
      degree: 0,
      inDegree: 0,
      outDegree: 0,
      totalFlowUsdB: 0,
      inFlowUsdB: 0,
      outFlowUsdB: 0,
    };
  }
  for (const r of relationships) {
    const src = map[r.source];
    const tgt = map[r.target];
    if (src) {
      src.degree += 1;
      src.outDegree += 1;
      src.outFlowUsdB += r.valueUsdB;
      src.totalFlowUsdB += r.valueUsdB;
    }
    if (tgt) {
      tgt.degree += 1;
      tgt.inDegree += 1;
      tgt.inFlowUsdB += r.valueUsdB;
      tgt.totalFlowUsdB += r.valueUsdB;
    }
  }
  return map;
}

export function getMostConnected(
  entities: Entity[],
  metrics: Record<string, EntityMetrics>,
  limit = 10,
): Array<{ entity: Entity; metric: EntityMetrics }> {
  return [...entities]
    .map((entity) => ({ entity, metric: metrics[entity.id] }))
    .filter((item) => item.metric && item.metric.degree > 0)
    .sort((a, b) => b.metric.degree - a.metric.degree || b.metric.totalFlowUsdB - a.metric.totalFlowUsdB)
    .slice(0, limit);
}

export function getEntityTypeCounts(entities: Entity[]): Record<EntityType, number> {
  const counts: Record<EntityType, number> = {
    company: 0,
    soe: 0,
    foreign: 0,
    fund: 0,
    contractor: 0,
    project: 0,
    family: 0,
    gov: 0,
  };
  for (const e of entities) {
    counts[e.type] += 1;
  }
  return counts;
}

export function getHeadlineBreakdown(relationships: Relationship[]): {
  totalUsdB: number;
  segments: HeadlineSegment[];
} {
  const bucket = new Map<NonNullable<Relationship['headlineCategory']>, { valueUsdB: number; count: number }>();
  for (const r of relationships) {
    if (!r.countInHeadline || !r.headlineCategory) continue;
    const prev = bucket.get(r.headlineCategory) ?? { valueUsdB: 0, count: 0 };
    bucket.set(r.headlineCategory, {
      valueUsdB: prev.valueUsdB + r.valueUsdB,
      count: prev.count + 1,
    });
  }
  const order: Array<NonNullable<Relationship['headlineCategory']>> = [
    'state_sovereign',
    'mining_downstream',
    'banking_credit',
    'fdi_tech_telecom',
    'conglomerate_supply',
    'infra_epc',
    'energy_transition',
  ];
  const segments: HeadlineSegment[] = order
    .map((key) => {
      const stats = bucket.get(key) ?? { valueUsdB: 0, count: 0 };
      const meta = HEADLINE_CATEGORY_META[key];
      return {
        key,
        label: meta.label,
        valueUsdB: stats.valueUsdB,
        color: meta.color,
        count: stats.count,
      };
    })
    .filter((s) => s.valueUsdB > 0);
  const totalUsdB = segments.reduce((sum, s) => sum + s.valueUsdB, 0);
  return { totalUsdB, segments };
}

export function getVerificationCounts(relationships: Relationship[]): {
  primary: number;
  reported: number;
} {
  let primary = 0;
  let reported = 0;
  for (const r of relationships) {
    if (r.verification === 'primary') primary += 1;
    else reported += 1;
  }
  return { primary, reported };
}

export function getDirectNeighbors(
  entityId: string,
  relationships: Relationship[],
  hops: 1 | 2 = 1,
): { nodeIds: Set<string>; edgeIds: Set<string> } {
  const nodeIds = new Set<string>([entityId]);
  const edgeIds = new Set<string>();
  let frontier = new Set<string>([entityId]);

  for (let h = 0; h < hops; h++) {
    const nextFrontier = new Set<string>();
    for (const r of relationships) {
      if (frontier.has(r.source) || frontier.has(r.target)) {
        edgeIds.add(r.id);
        if (!nodeIds.has(r.source)) {
          nodeIds.add(r.source);
          nextFrontier.add(r.source);
        }
        if (!nodeIds.has(r.target)) {
          nodeIds.add(r.target);
          nextFrontier.add(r.target);
        }
      }
    }
    frontier = nextFrontier;
  }

  return { nodeIds, edgeIds };
}

/** Trace directed money/ownership flow downstream and upstream from a selected entity */
export function traceCapitalFlow(
  entityId: string,
  relationships: Relationship[],
  maxDepth = 3,
): { nodeIds: Set<string>; edgeIds: Set<string>; totalUsdB: number } {
  const nodeIds = new Set<string>([entityId]);
  const edgeIds = new Set<string>();
  let totalUsdB = 0;

  const bfs = (direction: 'out' | 'in') => {
    const visited = new Set<string>([entityId]);
    let frontier = [entityId];
    for (let d = 0; d < maxDepth; d++) {
      const next: string[] = [];
      for (const cur of frontier) {
        for (const r of relationships) {
          const match = direction === 'out' ? r.source === cur : r.target === cur;
          if (!match) continue;
          const neighbor = direction === 'out' ? r.target : r.source;
          if (!edgeIds.has(r.id)) {
            edgeIds.add(r.id);
            totalUsdB += r.valueUsdB;
          }
          nodeIds.add(neighbor);
          if (!visited.has(neighbor)) {
            visited.add(neighbor);
            next.push(neighbor);
          }
        }
      }
      frontier = next;
    }
  };

  bfs('out');
  bfs('in');
  return { nodeIds, edgeIds, totalUsdB };
}

export function searchEntities(entities: Entity[], query: string, limit = 10): Entity[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const scored = entities
    .map((entity) => {
      const name = entity.name.toLowerCase();
      const short = (entity.shortName ?? '').toLowerCase();
      const ticker = (entity.ticker ?? '').toLowerCase();
      const country = entity.country.toLowerCase();
      const hq = entity.hq.toLowerCase();
      const sector = SECTOR_META[entity.sector].label.toLowerCase();
      const summary = entity.summary.toLowerCase();

      let score = 0;
      if (name === q || short === q || ticker === q) score = 100;
      else if (name.startsWith(q) || short.startsWith(q) || ticker.startsWith(q)) score = 70;
      else if (name.includes(q) || short.includes(q)) score = 50;
      else if (ticker.includes(q) || country.includes(q) || hq.includes(q)) score = 35;
      else if (sector.includes(q)) score = 25;
      else if (summary.includes(q)) score = 10;

      return { entity, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || b.entity.valueUsdB - a.entity.valueUsdB);

  return scored.slice(0, limit).map((item) => item.entity);
}

export interface SectorSummary {
  sector: SectorId;
  label: string;
  short: string;
  color: string;
  entityCount: number;
  soeCount: number;
  nationalCount: number;
  foreignCount: number;
  internalFlowUsdB: number;
  inflowUsdB: number;
  outflowUsdB: number;
  topEntities: Entity[];
}

export function computeSectorAnalytics(
  entities: Entity[],
  relationships: Relationship[],
): {
  sectors: SectorSummary[];
  matrix: Record<SectorId, Record<SectorId, number>>;
} {
  const sectorIds = Object.keys(SECTOR_META) as SectorId[];
  const byId = new Map(entities.map((e) => [e.id, e]));

  const matrix = {} as Record<SectorId, Record<SectorId, number>>;
  const summaryMap = {} as Record<SectorId, SectorSummary>;

  for (const s of sectorIds) {
    matrix[s] = {} as Record<SectorId, number>;
    for (const t of sectorIds) matrix[s][t] = 0;
    const meta = SECTOR_META[s];
    const members = entities.filter((e) => e.sector === s);
    summaryMap[s] = {
      sector: s,
      label: meta.label,
      short: meta.short,
      color: meta.color,
      entityCount: members.length,
      soeCount: members.filter((e) => e.origin === 'soe').length,
      nationalCount: members.filter((e) => e.origin === 'national').length,
      foreignCount: members.filter((e) => e.origin === 'foreign').length,
      internalFlowUsdB: 0,
      inflowUsdB: 0,
      outflowUsdB: 0,
      topEntities: [...members].sort((a, b) => b.valueUsdB - a.valueUsdB).slice(0, 4),
    };
  }

  for (const r of relationships) {
    const src = byId.get(r.source);
    const tgt = byId.get(r.target);
    if (!src || !tgt) continue;
    matrix[src.sector][tgt.sector] += r.valueUsdB;
    if (src.sector === tgt.sector) {
      summaryMap[src.sector].internalFlowUsdB += r.valueUsdB;
    } else {
      summaryMap[src.sector].outflowUsdB += r.valueUsdB;
      summaryMap[tgt.sector].inflowUsdB += r.valueUsdB;
    }
  }

  const sectors = sectorIds
    .map((s) => summaryMap[s])
    .sort((a, b) => b.inflowUsdB + b.outflowUsdB + b.internalFlowUsdB - (a.inflowUsdB + a.outflowUsdB + a.internalFlowUsdB));

  return { sectors, matrix };
}

export function filterRelationships(
  relationships: Relationship[],
  options: {
    relationTypes?: Set<RelationType>;
    verification?: 'all' | 'primary' | 'reported';
    minValueUsdB?: number;
  },
): Relationship[] {
  return relationships.filter((r) => {
    if (options.relationTypes && options.relationTypes.size > 0 && !options.relationTypes.has(r.type)) {
      return false;
    }
    if (options.verification && options.verification !== 'all' && r.verification !== options.verification) {
      return false;
    }
    if (typeof options.minValueUsdB === 'number' && r.valueUsdB < options.minValueUsdB) {
      return false;
    }
    return true;
  });
}

export function buildCsv(headers: string[], rows: Array<Array<string | number>>): string {
  const esc = (v: string | number) => {
    const s = String(v ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  return [headers.map(esc).join(','), ...rows.map((row) => row.map(esc).join(','))].join('\n');
}
