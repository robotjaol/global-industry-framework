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
  state: { x: -40, y: -420 },
  banking: { x: -560, y: -190 },
  mining: { x: 460, y: -260 },
  energy: { x: 110, y: -30 },
  auto: { x: 560, y: 240 },
  consumer: { x: -490, y: 280 },
  telecom: { x: -60, y: 420 },
  infra: { x: 260, y: 440 },
};

const CLUSTER_GRID: Record<SectorId, { x: number; y: number }> = {
  state: { x: -1020, y: -430 },
  banking: { x: -340, y: -430 },
  mining: { x: 340, y: -430 },
  energy: { x: 1020, y: -430 },
  consumer: { x: -1020, y: 430 },
  auto: { x: -340, y: 430 },
  telecom: { x: 340, y: 430 },
  infra: { x: 1020, y: 430 },
};

const GOLDEN_ANGLE = 2.399963229728653;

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
  const degBoost = Math.min(Math.sqrt(degree) * 2.1, 10.5);
  const valBoost = Math.min(Math.log10(Math.max(entity.valueUsdB, 0.05) + 1) * 3.1, 7.2);
  const typeBonus =
    entity.id === 'danantara' || entity.id === 'goi' || entity.id === 'msoe'
      ? 2.8
      : entity.tier <= 1 && degree >= 8
        ? 1.4
        : 0;
  return Math.max(3.2, Math.min(20, 2.7 + degBoost * 0.72 + valBoost * 0.55 + typeBonus));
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

/**
 * Scalable O(N) spatial-grid-accelerated force layout for 1,000+ entities.
 * Anchors hubs in sector constellations, places subsidiaries/contractors in tight
 * satellite halos around their primary parent, and relaxes overlaps via a spatial hash grid.
 */
function computeLargeNetworkLayout(
  entities: Entity[],
  relationships: Relationship[],
  metrics: Record<string, EntityMetrics>,
): ComputedLayout {
  const rand = seededRng(202604);
  const pos: Record<string, { x: number; y: number; vx: number; vy: number }> = {};

  // Sort by connectivity descending so major hubs establish constellation centers first
  const sorted = [...entities].sort(
    (a, b) => (metrics[b.id]?.degree ?? 0) - (metrics[a.id]?.degree ?? 0),
  );

  // Build strongest parent/anchor map for organic satellite grouping
  const anchorOf = new Map<string, string>();
  const degreeOf = (id: string) => metrics[id]?.degree ?? 0;
  for (const r of relationships) {
    const ds = degreeOf(r.source);
    const dt = degreeOf(r.target);
    if (ds > dt && !anchorOf.has(r.target)) {
      anchorOf.set(r.target, r.source);
    } else if (dt > ds && !anchorOf.has(r.source)) {
      anchorOf.set(r.source, r.target);
    }
  }

  // Place top hubs near their sector constellations
  const placedHubs = new Set<string>();
  const sectorIdx = new Map<SectorId, number>();
  for (const e of sorted) {
    const deg = degreeOf(e.id);
    if (deg >= 6 || e.tier <= 1 || !anchorOf.has(e.id)) {
      const idx = sectorIdx.get(e.sector) ?? 0;
      sectorIdx.set(e.sector, idx + 1);
      const center = SECTOR_CENTERS[e.sector];
      const angle = idx * GOLDEN_ANGLE;
      const dist = idx === 0 ? 10 : 48 + Math.sqrt(idx) * 58;
      pos[e.id] = {
        x: center.x + Math.cos(angle) * dist * 1.18,
        y: center.y + Math.sin(angle) * dist * 0.96,
        vx: 0,
        vy: 0,
      };
      placedHubs.add(e.id);
    }
  }

  // Place satellites around their anchor hub in phyllotaxis rings
  const satCount = new Map<string, number>();
  for (const e of sorted) {
    if (pos[e.id]) continue;
    const anchorId = anchorOf.get(e.id);
    const anchorPos = anchorId ? pos[anchorId] : undefined;
    if (anchorPos && anchorId) {
      const n = satCount.get(anchorId) ?? 0;
      satCount.set(anchorId, n + 1);
      const theta = n * GOLDEN_ANGLE + rand() * 0.15;
      const r = 34 + Math.sqrt(n + 1) * 20;
      pos[e.id] = {
        x: anchorPos.x + Math.cos(theta) * r,
        y: anchorPos.y + Math.sin(theta) * r,
        vx: 0,
        vy: 0,
      };
    } else {
      const center = SECTOR_CENTERS[e.sector];
      const theta = rand() * Math.PI * 2;
      const r = 120 + rand() * 240;
      pos[e.id] = {
        x: center.x + Math.cos(theta) * r,
        y: center.y + Math.sin(theta) * r,
        vx: 0,
        vy: 0,
      };
    }
  }

  // Fast spatial-grid relaxation (42 passes runs < 35ms for ~1,100 nodes)
  const cellSize = 64;
  const iterations = 42;
  const ids = entities.map((e) => e.id);
  const radii = entities.map((e) => getNodeRadius(e, metrics[e.id]));
  const idIndex = new Map(ids.map((id, i) => [id, i]));

  for (let step = 0; step < iterations; step++) {
    const grid = new Map<number, number[]>();
    for (let i = 0; i < ids.length; i++) {
      const p = pos[ids[i]];
      const gx = Math.floor(p.x / cellSize);
      const gy = Math.floor(p.y / cellSize);
      const key = ((gx + 2048) << 12) | ((gy + 2048) & 0xfff);
      let bucket = grid.get(key);
      if (!bucket) {
        bucket = [];
        grid.set(key, bucket);
      }
      bucket.push(i);
    }

    // Local collision & short-range repulsion inside 3x3 cells
    for (let i = 0; i < ids.length; i++) {
      const a = pos[ids[i]];
      const ra = radii[i];
      const gx = Math.floor(a.x / cellSize);
      const gy = Math.floor(a.y / cellSize);
      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          const key = ((gx + ox + 2048) << 12) | ((gy + oy + 2048) & 0xfff);
          const bucket = grid.get(key);
          if (!bucket) continue;
          for (let k = 0; k < bucket.length; k++) {
            const j = bucket[k];
            if (j <= i) continue;
            const b = pos[ids[j]];
            let dx = b.x - a.x;
            let dy = b.y - a.y;
            const distSq = dx * dx + dy * dy + 0.05;
            const minDist = ra + radii[j] + (placedHubs.has(ids[i]) && placedHubs.has(ids[j]) ? 24 : 11);
            if (distSq < minDist * minDist) {
              const dist = Math.sqrt(distSq);
              const push = (minDist - dist) * 0.28;
              const px = (dx / dist) * push;
              const py = (dy / dist) * push;
              a.vx -= px;
              a.vy -= py;
              b.vx += px;
              b.vy += py;
            }
          }
        }
      }
    }

    // Mild edge springs keep connected clusters coherent
    for (const r of relationships) {
      const a = pos[r.source];
      const b = pos[r.target];
      if (!a || !b) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      const ideal = (idIndex.get(r.source) ?? 0) < 100 && (idIndex.get(r.target) ?? 0) < 100 ? 150 : 62;
      if (dist > ideal) {
        const pull = (dist - ideal) * 0.008;
        const fx = (dx / dist) * pull;
        const fy = (dy / dist) * pull;
        a.vx += fx;
        a.vy += fy;
        b.vx -= fx;
        b.vy -= fy;
      }
    }

    // Sector constellation pull & damping
    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      const p = pos[e.id];
      const c = SECTOR_CENTERS[e.sector];
      p.vx += (c.x - p.x) * 0.0035;
      p.vy += (c.y - p.y) * 0.0035;
      p.vx *= 0.65;
      p.vy *= 0.65;
      const speed = Math.hypot(p.vx, p.vy);
      if (speed > 26) {
        p.vx = (p.vx / speed) * 26;
        p.vy = (p.vy / speed) * 26;
      }
      p.x += p.vx;
      p.y += p.vy;
    }
  }

  const positions: Record<string, NodePosition> = {};
  for (const id of ids) {
    positions[id] = { x: pos[id].x * 1.18, y: pos[id].y * 0.96 };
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

function computeNetworkLayout(
  entities: Entity[],
  relationships: Relationship[],
  metrics: Record<string, EntityMetrics>,
): ComputedLayout {
  if (entities.length > 220) {
    return computeLargeNetworkLayout(entities, relationships, metrics);
  }

  const rand = seededRng(202604);
  const pos: Record<string, { x: number; y: number; vx: number; vy: number }> = {};

  entities.forEach((e, idx) => {
    const center = SECTOR_CENTERS[e.sector];
    const angle = (idx * GOLDEN_ANGLE) % (Math.PI * 2);
    const radius = 38 + rand() * 145;
    pos[e.id] = {
      x: center.x + Math.cos(angle) * radius,
      y: center.y + Math.sin(angle) * radius,
      vx: 0,
      vy: 0,
    };
  });

  const ids = entities.map((e) => e.id);
  const iterations = 180;

  for (let step = 0; step < iterations; step++) {
    const cooling = 1 - step / (iterations + 30);
    for (let i = 0; i < ids.length; i++) {
      const a = pos[ids[i]];
      const ra = getNodeRadius(entities[i], metrics[ids[i]]);
      for (let j = i + 1; j < ids.length; j++) {
        const b = pos[ids[j]];
        const rb = getNodeRadius(entities[j], metrics[ids[j]]);
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distSq = dx * dx + dy * dy + 0.01;
        const dist = Math.sqrt(distSq);
        const repulse = 5600 / distSq;
        const fx = (dx / dist) * repulse;
        const fy = (dy / dist) * repulse;
        a.vx -= fx;
        a.vy -= fy;
        b.vx += fx;
        b.vy += fy;

        const minDist = ra + rb + 38;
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

    for (const r of relationships) {
      const a = pos[r.source];
      const b = pos[r.target];
      if (!a || !b) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      const ideal = r.type === 'subsidiary' ? 110 : r.type === 'ownership' ? 145 : 170;
      const pull = (dist - ideal) * 0.022;
      a.vx += (dx / dist) * pull;
      a.vy += (dy / dist) * pull;
      b.vx -= (dx / dist) * pull;
      b.vy -= (dy / dist) * pull;
    }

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
      const speed = Math.hypot(p.vx, p.vy);
      if (speed > maxStep) {
        p.vx = (p.vx / speed) * maxStep;
        p.vy = (p.vy / speed) * maxStep;
      }
      p.x += p.vx;
      p.y += p.vy;
    }
  }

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
  const isLarge = entities.length > 220;
  const orbitRadii = isLarge ? [145, 380, 740, 1080] : [110, 235, 365, 495];

  const sortedBySector = [...entities].sort((a, b) => {
    const sa = SECTOR_ORDER.indexOf(a.sector);
    const sb = SECTOR_ORDER.indexOf(b.sector);
    if (sa !== sb) return sa - sb;
    return (metrics[b.id]?.degree ?? 0) - (metrics[a.id]?.degree ?? 0);
  });

  const ring0Ids = new Set(['goi', 'danantara', 'msoe', 'mandiri', 'mind_id', 'pertamina', 'pln', 'telkom', 'bri', 'bca', 'astra']);
  const ring0 = sortedBySector.filter((e) => ring0Ids.has(e.id));
  const ring0Set = new Set(ring0.map((e) => e.id));
  const ring1 = sortedBySector.filter(
    (e) => !ring0Set.has(e.id) && (e.tier <= 1 && (metrics[e.id]?.degree ?? 0) >= (isLarge ? 3 : 2)),
  );
  const ring1Set = new Set(ring1.map((e) => e.id));
  const ring2 = sortedBySector.filter((e) => !ring0Set.has(e.id) && !ring1Set.has(e.id) && e.type !== 'foreign' && e.type !== 'contractor');
  const ring2Set = new Set(ring2.map((e) => e.id));
  const ring3 = sortedBySector.filter((e) => !ring0Set.has(e.id) && !ring1Set.has(e.id) && !ring2Set.has(e.id));

  const rings = [ring0, ring1, ring2, ring3];
  rings.forEach((group, rIdx) => {
    const baseRadius = orbitRadii[rIdx];
    const startAngle = -Math.PI / 2 + rIdx * 0.14;
    const subRings = isLarge && group.length > 90 ? Math.ceil(group.length / 110) : 1;
    group.forEach((e, i) => {
      const band = i % subRings;
      const radius = baseRadius + band * 52 - ((subRings - 1) * 26);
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
    bounds: computeBounds(positions, 130),
  };
}

function computeClustersLayout(
  entities: Entity[],
  metrics: Record<string, EntityMetrics>,
): ComputedLayout {
  const positions: Record<string, NodePosition> = {};
  const halos: ClusterHalo[] = [];
  const isLarge = entities.length > 220;

  for (const sector of SECTOR_ORDER) {
    const center = CLUSTER_GRID[sector];
    const members = entities
      .filter((e) => e.sector === sector)
      .sort((a, b) => (metrics[b.id]?.degree ?? 0) - (metrics[a.id]?.degree ?? 0));

    let maxR = 80;
    members.forEach((e, idx) => {
      if (idx === 0) {
        positions[e.id] = { x: center.x, y: center.y };
      } else {
        const radius = isLarge
          ? 28 + Math.sqrt(idx) * 23
          : idx <= 5
            ? 74
            : 126;
        const angle = isLarge
          ? idx * GOLDEN_ANGLE
          : -Math.PI / 2 + ((idx <= 5 ? idx - 1 : idx - 6) / Math.max(1, idx <= 5 ? Math.min(5, members.length - 1) : members.length - 6)) * Math.PI * 2;
        positions[e.id] = {
          x: center.x + Math.cos(angle) * radius,
          y: center.y + Math.sin(angle) * radius,
        };
        if (radius + 24 > maxR) maxR = radius + 24;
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
    bounds: computeBounds(positions, 150),
  };
}

function computeFlowLayout(
  entities: Entity[],
  metrics: Record<string, EntityMetrics>,
): ComputedLayout {
  const positions: Record<string, NodePosition> = {};
  const isLarge = entities.length > 220;
  const colXs = isLarge ? [-1080, -360, 360, 1080] : [-690, -230, 230, 690];

  const colHeaders: FlowColumnHeader[] = [
    { title: '01 · CAPITAL & GLOBAL', subtitle: 'State, SWFs & multinationals', x: colXs[0] },
    { title: '02 · HOLDINGS & BANKS', subtitle: 'Conglomerates & SOE parents', x: colXs[1] },
    { title: '03 · OPERATING UNITS', subtitle: 'Subsidiaries, miners & carriers', x: colXs[2] },
    { title: '04 · ASSETS, EPC & SUPPLIERS', subtitle: 'Parks, smelters, contractors & retail', x: colXs[3] },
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

    const cols = isLarge ? Math.max(2, Math.min(8, Math.ceil(Math.sqrt(group.length / 4)))) : group.length > 14 ? 2 : 1;
    const rows = Math.ceil(group.length / cols);
    const colSpacing = isLarge ? 42 : 48;
    const rowSpacing = isLarge ? 26 : 36;
    const totalH = Math.max(680, rows * rowSpacing);
    const startY = -totalH / 2 + 40;
    if (startY < globalMinY) globalMinY = startY;

    group.forEach((e, i) => {
      const r = Math.floor(i / cols);
      const c = i % cols;
      const offsetX = (c - (cols - 1) / 2) * colSpacing;
      positions[e.id] = {
        x: colXs[colIdx] + offsetX,
        y: startY + r * (rows > 1 ? (totalH - 40) / (rows - 1) : 0),
      };
    });
  });

  const bounds = computeBounds(positions, 160);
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
  const isLarge = entities.length > 220;
  const tierYs = isLarge ? [-540, -180, 200, 560] : [-330, -110, 120, 340];
  const tierLabels = [
    'TIER 0 — SOVEREIGN, FAMILIES & GLOBAL PARENTS',
    'TIER 1 — CORE HOLDINGS, BUMN & TOP BANKS',
    'TIER 2 — OPERATING SUBSIDIARIES & JOINT VENTURES',
    'TIER 3 — INDUSTRIAL PARKS, EPC & SUPPLIERS',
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

    const rows = isLarge ? Math.max(1, Math.min(6, Math.ceil(group.length / 72))) : group.length > 16 ? 2 : 1;
    const cols = Math.ceil(group.length / rows);
    const spanW = isLarge ? Math.max(1900, cols * 34) : Math.max(1180, group.length * 64);
    const startX = -spanW / 2;
    const stepX = cols > 1 ? spanW / (cols - 1) : 0;
    const rowStepY = isLarge ? 36 : 48;

    group.forEach((e, i) => {
      const r = Math.floor(i / cols);
      const c = i % cols;
      positions[e.id] = {
        x: startX + c * stepX,
        y: tierYs[tIdx] + (r - (rows - 1) / 2) * rowStepY,
      };
    });
  });

  return {
    positions,
    halos: [],
    flowColumns: [],
    orbitRadii: [],
    tierLines: tierLabels.map((label, i) => ({ label, y: tierYs[i] })),
    bounds: computeBounds(positions, 150),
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
