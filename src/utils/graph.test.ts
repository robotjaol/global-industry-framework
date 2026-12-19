import test from 'node:test';
import assert from 'node:assert/strict';
import { ENTITIES } from '../data/entities';
import { RELATIONSHIPS } from '../data/edges';
import { CASE_FILES } from '../data/caseFiles';
import {
  computeEntityMetrics,
  computeSectorAnalytics,
  filterRelationships,
  formatUsdB,
  getDirectNeighbors,
  getHeadlineBreakdown,
  getMostConnected,
  searchEntities,
  traceCapitalFlow,
} from './graphAnalytics';
import { computeGraphLayout } from './graphLayout';

test('dataset referential integrity: all edges reference existing entities', () => {
  const ids = new Set(ENTITIES.map((e) => e.id));
  assert.equal(ids.size, ENTITIES.length, 'Entity IDs must be unique');

  const edgeIds = new Set<string>();
  for (const r of RELATIONSHIPS) {
    assert.ok(ids.has(r.source), `Missing source entity "${r.source}" on edge "${r.id}"`);
    assert.ok(ids.has(r.target), `Missing target entity "${r.target}" on edge "${r.id}"`);
    assert.ok(!edgeIds.has(r.id), `Duplicate edge ID "${r.id}"`);
    edgeIds.add(r.id);
    assert.ok(r.valueUsdB > 0, `Edge "${r.id}" must have positive value`);
  }
});

test('case files only reference valid entity IDs', () => {
  const ids = new Set(ENTITIES.map((e) => e.id));
  for (const cf of CASE_FILES) {
    assert.ok(cf.entityIds.length >= 4, `Case file "${cf.id}" should have >= 4 entities`);
    for (const id of cf.entityIds) {
      assert.ok(ids.has(id), `Case file "${cf.id}" references missing entity "${id}"`);
    }
  }
});

test('headline breakdown aggregates non-double-counted capital accurately', () => {
  const { totalUsdB, segments } = getHeadlineBreakdown(RELATIONSHIPS);
  assert.ok(totalUsdB > 100, 'Total tracked capital should exceed $100B');
  const sum = segments.reduce((acc, s) => acc + s.valueUsdB, 0);
  assert.ok(Math.abs(sum - totalUsdB) < 0.001);
  assert.ok(segments.length >= 5);
});

test('metrics, hubs, neighbors, and flow tracing work cleanly', () => {
  const metrics = computeEntityMetrics(ENTITIES, RELATIONSHIPS);
  const top = getMostConnected(ENTITIES, metrics, 5);
  assert.equal(top.length, 5);
  assert.ok(top[0].metric.degree >= top[1].metric.degree);

  const ego = getDirectNeighbors('mind_id', RELATIONSHIPS, 1);
  assert.ok(ego.nodeIds.has('ptfi'));
  assert.ok(ego.nodeIds.has('antam'));
  assert.ok(ego.edgeIds.size >= 5);

  const flow = traceCapitalFlow('danantara', RELATIONSHIPS, 2);
  assert.ok(flow.nodeIds.has('pertamina'));
  assert.ok(flow.nodeIds.has('mandiri'));
  assert.ok(flow.totalUsdB > 50);
});

test('search and filtering behave predictably', () => {
  const matches = searchEntities(ENTITIES, 'pertamina', 5);
  assert.ok(matches.length >= 1);
  assert.equal(matches[0].id, 'pertamina');

  const tickerMatch = searchEntities(ENTITIES, 'BBCA', 5);
  assert.equal(tickerMatch[0].id, 'bca');

  const primaryOnly = filterRelationships(RELATIONSHIPS, { verification: 'primary' });
  assert.ok(primaryOnly.length > 0 && primaryOnly.length < RELATIONSHIPS.length);

  const highValue = filterRelationships(RELATIONSHIPS, { minValueUsdB: 10 });
  assert.ok(highValue.every((r) => r.valueUsdB >= 10));
});

test('sector analytics matrix sums properly', () => {
  const { sectors, matrix } = computeSectorAnalytics(ENTITIES, RELATIONSHIPS);
  assert.equal(sectors.length, 8);
  assert.ok(matrix.mining.mining > 0);
  assert.ok(matrix.banking.energy >= 0);
});

test('all 5 graph layout modes produce finite coordinates for every entity', () => {
  const metrics = computeEntityMetrics(ENTITIES, RELATIONSHIPS);
  for (const mode of ['network', 'orbit', 'clusters', 'flow', 'holdings'] as const) {
    const layout = computeGraphLayout(mode, ENTITIES, RELATIONSHIPS, metrics);
    for (const e of ENTITIES) {
      const p = layout.positions[e.id];
      assert.ok(p, `Missing position for ${e.id} in ${mode}`);
      assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y), `Non-finite coords in ${mode} for ${e.id}`);
    }
    assert.ok(layout.bounds.maxX > layout.bounds.minX);
  }
});

test('formatUsdB renders clean tabular units', () => {
  assert.equal(formatUsdB(0.45), '$450M');
  assert.equal(formatUsdB(12.34), '$12.34B');
  assert.equal(formatUsdB(124.5), '$124.5B');
  assert.equal(formatUsdB(1500), '$1.50T');
});

test('ecosystem meets 1,000+ unique entity scale with zero orphans and 14+ case files', () => {
  assert.ok(ENTITIES.length >= 1000, `Expected >= 1000 entities, got ${ENTITIES.length}`);
  assert.ok(RELATIONSHIPS.length >= 1400, `Expected >= 1400 links, got ${RELATIONSHIPS.length}`);
  assert.ok(CASE_FILES.length >= 14, `Expected >= 14 case files, got ${CASE_FILES.length}`);

  const metrics = computeEntityMetrics(ENTITIES, RELATIONSHIPS);
  const orphans = ENTITIES.filter((e) => (metrics[e.id]?.degree ?? 0) === 0);
  assert.equal(orphans.length, 0, `Found orphan entities: ${orphans.map((o) => o.id).join(', ')}`);
});

