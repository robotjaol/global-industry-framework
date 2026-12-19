import { Entity, LayoutMode, Relationship, SectorId } from '../types/ecosystem';
import { EntityMetrics } from './graphAnalytics';

export interface NodePosition {
  x: number;
  y: number;
}

export interface ClusterHalo {
  sector: SectorId;
  x: number;
  y: number;
  radius: number;
}

export interface FlowColumnHeader {
  title: string;
  subtitle: string;
  x: number;
}

export interface ComputedLayout {
  positions: Record<string, NodePosition>;
  halos: ClusterHalo[];
  flowColumns: FlowColumnHeader[];
  orbitRadii: number[];
  tierLines: Array<{ label: string; y: number }>;
  bounds: { minX: number; maxX: number; minY: number; maxY: number };
}

const SECTOR_ORDER: SectorId[] = [
  'state',
  'banking',
  'mining',
  'energy',
  'auto',
  'consumer',
  'telecom',
  'infra',
];

const SECTOR_CENTERS: Record<SectorId, { x: number; y: number }> = {
  state: { x: -40, y: -330 },
  banking: { x: -410, y: -150 },
  mining: { x: 320, y: -180 },
  energy: { x: 40, y: -20 },
  auto: { x: 390, y: 170 },
  consumer: { x: -340, y: 200 },
  telecom: { x: -40, y: 310 },
  infra: { x: 240, y: 340 },
};

const CLUSTER_GRID: Record<SectorId, { x: number; y: number }> = {
  state: { x: -510, y: -210 },
  banking: { x: -170, y: -210 },
  mining: { x: 170, y: -210 },
  energy: { x: 510, y: -210 },
  consumer: { x: -510, y: 200 },
  auto: { x: -170, y: 200 },
  telecom: { x: 170, y: 200 },
  infra: { x: 510, y: 200 },
};

/** Deterministic seeded PRNG (mulberry32) */
function seededRng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getNodeRadius(entity: Entity, metric?: EntityMetrics): number {
  const degree = metric?.degree ?? 1;
  const degBoost = Math.min(degree, 18) * 0.9;
  const valBoost = Math.min(Math.log10(Math.max(entity.valueUsdB, 0.25) + 1) * 4.1, 10);
  const typeBonus =
    entity.type === 'soe' || entity.id === 'danantara' || entity.id === 'goi'
      ? 2.2
      : entity.type === 'project'
        ? 1.5
        : 0;
  return Math.max(5.5, Math.min(24, 5.2 + degBoost + valBoost * 0.65 + typeBonus));
}

function computeBounds(positions: Record<string, NodePosition>, pad = 120) {
  const vals = Object.values(positions);
  if (vals.length === 0) return { minX: -500, maxX: 500, minY: -400, maxY: 400 };
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of vals) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  return { minX: minX - pad, maxX: maxX + pad, minY: minY - pad, maxY: maxY + pad };
}

function computeNetworkLayout(
  entities: Entity[],
  relationships: Relationship[],
  metrics: Record<string, EntityMetrics>,
): ComputedLayout {
  const rand = seededRng(202604);
  const pos: Record<string, { x: number; y: number; vx: number; vy: number }> = {};

  // Initialize near sector centers with slight deterministic spiral scatter
  entities.forEach((e, idx) => {
    const center = SECTOR_CENTERS[e.sector];
    const angle = (idx * 2.39996) % (Math.PI * 2);
    const radius = 38 + (rand() * 145);
    pos[e.id] = {
      x: center.x + Math.cos(angle) * radius,
      y: center.y + Math.sin(angle) * radius,
      vx: 0,
      vy: 0,
    };
  });

  const ids = entities.map((e) => e.id);
  const iterations = 260;

  for (let step = 0; step < iterations; step++) {
    const cooling = 1 - step / (iterations + 30);

    // Pairwise repulsion (prevents overlap and keeps breathable dark-void spacing)
    for (let i = 0; i < ids.length; i++) {
      const a = pos[ids[i]];
      const ra = getNodeRadius(entities[i], metrics[ids[i]]);
      for (let j = i + 1; j < ids.length; j++) {
        const b = pos[ids[j]];
        const rb = getNodeRadius(entities[j], metrics[ids[j]]);
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        const distSq = dx * dx + dy * dy + 0.01;
        const dist = Math.sqrt(distSq);

        // Coulomb repulsion
        const repulse = 6200 / distSq;
        const fx = (dx / dist) * repulse;
        const fy = (dy / dist) * repulse;
        a.vx -= fx;
        a.vy -= fy;
        b.vx += fx;
        b.vy += fy;

        // Hard minimum cushion so labels and nodes breathe cleanly
        const minDist = ra + rb + 42;
        if (dist < minDist) {
          const push = (minDist - dist) * 0.24;
          const px = (dx / dist) * push;
          const py = (dy / dist) * push;
          a.vx -= px;
          a.vy -= py;
          b.vx += px;
          b.vy += py;
        }
      }
    }

    // Spring attraction along edges
    for (const r of relationships) {
      const a = pos[r.source];
      const b = pos[r.target];
      if (!a || !b) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      const ideal = r.type === 'subsidiary' ? 115 : r.type === 'ownership' ? 150 : 175;
      const pull = (dist - ideal) * 0.022;
      const fx = (dx / dist) * pull;
      const fy = (dy / dist) * pull;
      a.vx += fx;
      a.vy += fy;
      b.vx -= fx;
      b.vy -= fy;
    }

    // Gentle sector constellation pull + mild centering gravity
    for (const e of entities) {
      const p = pos[e.id];
      const c = SECTOR_CENTERS[e.sector];
      p.vx += (c.x - p.x) * 0.011;
      p.vy += (c.y - p.y) * 0.011;
      p.vx += -p.x * 0.0022;
      p.vy += -p.y * 0.0022;

      p.vx *= 0.78;
      p.vy *= 0.78;
      const maxStep = 28 * cooling + 2;
      const speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
      if (speed > maxStep) {
        p.vx = (p.vx / speed) * maxStep;
        p.vy = (p.vy / speed) * maxStep;
      }
      p.x += p.vx;
      p.y += p.vy;
    }
  }

  // Slight aspect stretch to fill 16:9 widescreen gracefully
  const positions: Record<string, NodePosition> = {};
  for (const id of ids) {
    positions[id] = { x: pos[id].x * 1.16, y: pos[id].y * 0.96 };
  }

  return {
    positions,
    halos: [],
    flowColumns: [],
    orbitRadii: [],
    tierLines: [],
    bounds: computeBounds(positions, 110),
  };
}

function computeOrbitLayout(
  entities: Entity[],
  metrics: Record<string, EntityMetrics>,
): ComputedLayout {
  const positions: Record<string, NodePosition> = {};
  const orbitRadii = [110, 235, 365, 495];

  const sortedBySector = [...entities].sort((a, b) => {
    const sa = SECTOR_ORDER.indexOf(a.sector);
    const sb = SECTOR_ORDER.indexOf(b.sector);
    if (sa !== sb) return sa - sb;
    return (metrics[b.id]?.degree ?? 0) - (metrics[a.id]?.degree ?? 0);
  });

  // Ring 0: top sovereign / central hubs (tier 0 domestic or top 6 connected)
  const ring0 = sortedBySector.filter((e) => e.id === 'goi' || e.id === 'danantara' || e.id === 'msoe' || e.id === 'mandiri' || e.id === 'mind_id' || e.id === 'pertamina' || e.id === 'pln' || e.id === 'telkom');
  const ring0Set = new Set(ring0.map((e) => e.id));
  const ring1 = sortedBySector.filter((e) => !ring0Set.has(e.id) && (e.tier === 1 || e.type === 'company' && (metrics[e.id]?.degree ?? 0) >= 4));
  const ring1Set = new Set(ring1.map((e) => e.id));
  const ring2 = sortedBySector.filter((e) => !ring0Set.has(e.id) && !ring1Set.has(e.id) && e.type !== 'foreign');
  const ring2Set = new Set(ring2.map((e) => e.id));
  const ring3 = sortedBySector.filter((e) => !ring0Set.has(e.id) && !ring1Set.has(e.id) && !ring2Set.has(e.id));

  const rings = [ring0, ring1, ring2, ring3];
  rings.forEach((group, rIdx) => {
    const radius = orbitRadii[rIdx];
    const startAngle = -Math.PI / 2 + rIdx * 0.14;
    group.forEach((e, i) => {
      const theta = startAngle + (i / Math.max(group.length, 1)) * Math.PI * 2;
      positions[e.id] = {
        x: Math.cos(theta) * radius,
        y: Math.sin(theta) * radius,
      };
    });
  });

  return {
    positions,
    halos: [],
    flowColumns: [],
    orbitRadii,
    tierLines: [],
    bounds: computeBounds(positions, 110),
  };
}

function computeClustersLayout(
  entities: Entity[],
  metrics: Record<string, EntityMetrics>,
): ComputedLayout {
  const positions: Record<string, NodePosition> = {};
  const halos: ClusterHalo[] = [];

  for (const sector of SECTOR_ORDER) {
    const center = CLUSTER_GRID[sector];
    const members = entities
      .filter((e) => e.sector === sector)
      .sort((a, b) => (metrics[b.id]?.degree ?? 0) - (metrics[a.id]?.degree ?? 0));

    let maxR = 72;
    members.forEach((e, idx) => {
      if (idx === 0) {
        positions[e.id] = { x: center.x, y: center.y };
      } else {
        const ring = idx <= 5 ? 1 : 2;
        const countInRing = ring === 1 ? Math.min(5, members.length - 1) : Math.max(1, members.length - 6);
        const posInRing = ring === 1 ? idx - 1 : idx - 6;
        const radius = ring === 1 ? 74 : 126;
        const angle = -Math.PI / 2 + (posInRing / countInRing) * Math.PI * 2 + ring * 0.35;
        positions[e.id] = {
          x: center.x + Math.cos(angle) * radius,
          y: center.y + Math.sin(angle) * radius,
        };
        if (radius + 26 > maxR) maxR = radius + 26;
      }
    });

    halos.push({ sector, x: center.x, y: center.y, radius: maxR });
  }

  return {
    positions,
    halos,
    flowColumns: [],
    orbitRadii: [],
    tierLines: [],
    bounds: computeBounds(positions, 130),
  };
}

function computeFlowLayout(
  entities: Entity[],
  metrics: Record<string, EntityMetrics>,
): ComputedLayout {
  const positions: Record<string, NodePosition> = {};
  const colXs = [-690, -230, 230, 690];

  const colHeaders: FlowColumnHeader[] = [
    { title: '01 · CAPITAL & GLOBAL', subtitle: 'State, SWFs & multinationals', x: colXs[0] },
    { title: '02 · HOLDINGS & BANKS', subtitle: 'Conglomerates & SOE parents', x: colXs[1] },
    { title: '03 · OPERATING UNITS', subtitle: 'Subsidiaries, miners & carriers', x: colXs[2] },
    { title: '04 · ASSETS & EPC', subtitle: 'Parks, smelters, rail & retail', x: colXs[3] },
  ];

  const buckets: Entity[][] = [[], [], [], []];
  for (const e of entities) {
    buckets[e.tier].push(e);
  }

  let globalMinY = Infinity;
  buckets.forEach((group, colIdx) => {
    group.sort((a, b) => {
      const sa = SECTOR_ORDER.indexOf(a.sector);
      const sb = SECTOR_ORDER.indexOf(b.sector);
      if (sa !== sb) return sa - sb;
      return (metrics[b.id]?.totalFlowUsdB ?? 0) - (metrics[a.id]?.totalFlowUsdB ?? 0);
    });

    const totalH = Math.max(680, group.length * 36);
    const startY = -totalH / 2 + 40;
    const step = group.length > 1 ? (totalH - 60) / (group.length - 1) : 0;
    if (startY < globalMinY) globalMinY = startY;

    group.forEach((e, i) => {
      // Stagger dense columns horizontally so node dots never kiss
      const stagger = group.length > 20 ? (i % 2 === 0 ? -36 : 36) : group.length > 14 ? (i % 2 === 0 ? -20 : 20) : 0;
      positions[e.id] = {
        x: colXs[colIdx] + stagger,
        y: startY + i * step,
      };
    });
  });

  const bounds = computeBounds(positions, 145);
  bounds.minY = Math.min(bounds.minY, globalMinY - 120);

  return {
    positions,
    halos: [],
    flowColumns: colHeaders,
    orbitRadii: [],
    tierLines: [],
    bounds,
  };
}

function computeHoldingsLayout(
  entities: Entity[],
  metrics: Record<string, EntityMetrics>,
): ComputedLayout {
  const positions: Record<string, NodePosition> = {};
  const tierYs = [-330, -110, 120, 340];
  const tierLabels = [
    'TIER 0 — SOVEREIGN, FAMILIES & GLOBAL PARENTS',
    'TIER 1 — CORE HOLDINGS, BUMN & TOP BANKS',
    'TIER 2 — OPERATING SUBSIDIARIES & JOINT VENTURES',
    'TIER 3 — INDUSTRIAL PARKS, EPC & CONTRACTORS',
  ];

  const buckets: Entity[][] = [[], [], [], []];
  for (const e of entities) buckets[e.tier].push(e);

  buckets.forEach((group, tIdx) => {
    group.sort((a, b) => {
      const sa = SECTOR_ORDER.indexOf(a.sector);
      const sb = SECTOR_ORDER.indexOf(b.sector);
      if (sa !== sb) return sa - sb;
      return (metrics[b.id]?.degree ?? 0) - (metrics[a.id]?.degree ?? 0);
    });

    const spanW = Math.max(1180, group.length * 64);
    const startX = -spanW / 2;
    const step = group.length > 1 ? spanW / (group.length - 1) : 0;

    group.forEach((e, i) => {
      const staggerY = group.length > 16 ? (i % 2 === 0 ? -24 : 24) : 0;
      positions[e.id] = {
        x: startX + i * step,
        y: tierYs[tIdx] + staggerY,
      };
    });
  });

  return {
    positions,
    halos: [],
    flowColumns: [],
    orbitRadii: [],
    tierLines: tierLabels.map((label, i) => ({ label, y: tierYs[i] })),
    bounds: computeBounds(positions, 140),
  };
}

export function computeGraphLayout(
  mode: LayoutMode,
  entities: Entity[],
  relationships: Relationship[],
  metrics: Record<string, EntityMetrics>,
): ComputedLayout {
  switch (mode) {
    case 'orbit':
      return computeOrbitLayout(entities, metrics);
    case 'clusters':
      return computeClustersLayout(entities, metrics);
    case 'flow':
      return computeFlowLayout(entities, metrics);
    case 'holdings':
      return computeHoldingsLayout(entities, metrics);
    case 'network':
    default:
      return computeNetworkLayout(entities, relationships, metrics);
  }
}
