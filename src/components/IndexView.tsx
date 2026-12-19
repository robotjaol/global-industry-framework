import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Download, Search } from 'lucide-react';
import {
  ENTITY_META,
  Entity,
  EntityType,
  RELATION_META,
  RelationType,
  Relationship,
  SECTOR_META,
} from '../types/ecosystem';
import { EntityMetrics, buildCsv, formatUsdB } from '../utils/graphAnalytics';

interface IndexViewProps {
  entities: Entity[];
  relationships: Relationship[];
  metrics: Record<string, EntityMetrics>;
  onJumpToEntity: (entityId: string) => void;
  onJumpToEdge: (edgeId: string) => void;
}

type EntitySortKey = 'name' | 'type' | 'sector' | 'valueUsdB' | 'degree' | 'totalFlowUsdB';
type EdgeSortKey = 'source' | 'target' | 'type' | 'valueUsdB' | 'verification';

export const IndexView: React.FC<IndexViewProps> = ({
  entities,
  relationships,
  metrics,
  onJumpToEntity,
  onJumpToEdge,
}) => {
  const [subTab, setSubTab] = useState<'entities' | 'links'>('entities');
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | EntityType>('all');
  const [relFilter, setRelFilter] = useState<'all' | RelationType>('all');
  const [eSort, setESort] = useState<{ key: EntitySortKey; dir: 'asc' | 'desc' }>({
    key: 'degree',
    dir: 'desc',
  });
  const [rSort, setRSort] = useState<{ key: EdgeSortKey; dir: 'asc' | 'desc' }>({
    key: 'valueUsdB',
    dir: 'desc',
  });
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 60;

  const byId = useMemo(() => new Map(entities.map((e) => [e.id, e])), [entities]);

  const filteredEntities = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = entities.filter((e) => {
      if (typeFilter !== 'all' && e.type !== typeFilter) return false;
      if (!q) return true;
      return (
        e.name.toLowerCase().includes(q) ||
        (e.ticker ?? '').toLowerCase().includes(q) ||
        e.country.toLowerCase().includes(q) ||
        SECTOR_META[e.sector].label.toLowerCase().includes(q)
      );
    });
    const mult = eSort.dir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      if (eSort.key === 'name') return a.name.localeCompare(b.name) * mult;
      if (eSort.key === 'type') return a.type.localeCompare(b.type) * mult;
      if (eSort.key === 'sector') return a.sector.localeCompare(b.sector) * mult;
      if (eSort.key === 'valueUsdB') return (a.valueUsdB - b.valueUsdB) * mult;
      if (eSort.key === 'degree') return ((metrics[a.id]?.degree ?? 0) - (metrics[b.id]?.degree ?? 0)) * mult;
      return ((metrics[a.id]?.totalFlowUsdB ?? 0) - (metrics[b.id]?.totalFlowUsdB ?? 0)) * mult;
    });
  }, [entities, query, typeFilter, eSort, metrics]);

  const filteredLinks = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = relationships.filter((r) => {
      if (relFilter !== 'all' && r.type !== relFilter) return false;
      if (!q) return true;
      const src = byId.get(r.source)?.name.toLowerCase() ?? '';
      const tgt = byId.get(r.target)?.name.toLowerCase() ?? '';
      return (
        src.includes(q) ||
        tgt.includes(q) ||
        r.label.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.citation.toLowerCase().includes(q)
      );
    });
    const mult = rSort.dir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      if (rSort.key === 'source') return (byId.get(a.source)?.name ?? '').localeCompare(byId.get(b.source)?.name ?? '') * mult;
      if (rSort.key === 'target') return (byId.get(a.target)?.name ?? '').localeCompare(byId.get(b.target)?.name ?? '') * mult;
      if (rSort.key === 'type') return a.type.localeCompare(b.type) * mult;
      if (rSort.key === 'verification') return a.verification.localeCompare(b.verification) * mult;
      return (a.valueUsdB - b.valueUsdB) * mult;
    });
  }, [relationships, query, relFilter, rSort, byId]);

  const toggleESort = (key: EntitySortKey) => {
    setPage(1);
    setESort((prev) => ({ key, dir: prev.key === key && prev.dir === 'desc' ? 'asc' : 'desc' }));
  };

  const toggleRSort = (key: EdgeSortKey) => {
    setPage(1);
    setRSort((prev) => ({ key, dir: prev.key === key && prev.dir === 'desc' ? 'asc' : 'desc' }));
  };

  const activeTotal = subTab === 'entities' ? filteredEntities.length : filteredLinks.length;
  const totalPages = Math.max(1, Math.ceil(activeTotal / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageStart = (safePage - 1) * PAGE_SIZE;
  const pagedEntities = filteredEntities.slice(pageStart, pageStart + PAGE_SIZE);
  const pagedLinks = filteredLinks.slice(pageStart, pageStart + PAGE_SIZE);

  const handleExportCsv = () => {
    let csv = '';
    let filename = '';
    if (subTab === 'entities') {
      filename = 'kapital-id-entities.csv';
      csv = buildCsv(
        ['ID', 'Name', 'Type', 'Origin', 'Country', 'HQ', 'Sector', 'Ticker', 'Scale (USD B)', 'Mapped Links', 'Total Flow (USD B)'],
        filteredEntities.map((e) => [
          e.id,
          e.name,
          ENTITY_META[e.type].label,
          e.origin,
          e.country,
          e.hq,
          SECTOR_META[e.sector].label,
          e.ticker ?? '',
          e.valueUsdB,
          metrics[e.id]?.degree ?? 0,
          (metrics[e.id]?.totalFlowUsdB ?? 0).toFixed(2),
        ]),
      );
    } else {
      filename = 'kapital-id-relationships.csv';
      csv = buildCsv(
        ['ID', 'Source', 'Target', 'Type', 'Label', 'Value (USD B)', 'Stake (%)', 'Timeframe', 'Verification', 'Citation'],
        filteredLinks.map((r) => [
          r.id,
          byId.get(r.source)?.name ?? r.source,
          byId.get(r.target)?.name ?? r.target,
          RELATION_META[r.type].label,
          r.label,
          r.valueUsdB,
          r.stakePct ?? '',
          r.timeframe,
          r.verification,
          r.citation,
        ]),
      );
    }
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const SortIcon = ({ active, dir }: { active: boolean; dir: 'asc' | 'desc' }) =>
    active ? (
      dir === 'asc' ? (
        <ArrowUp className="w-3 h-3 text-[#e8ff00]" />
      ) : (
        <ArrowDown className="w-3 h-3 text-[#e8ff00]" />
      )
    ) : null;

  return (
    <main className="fixed inset-0 pt-20 pb-8 px-4 md:px-8 overflow-y-auto scroll-quiet bg-[#080808]">
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        {/* Heading */}
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#1f1f1e] pb-5">
          <div>
            <div className="font-mono-tabular text-[10px] tracking-[0.14em] text-[#7c7c78] mb-2">
              DATABASE / FULL LEDGER
            </div>
            <h1 className="text-[32px] md:text-[40px] font-normal leading-none tracking-[-0.02em] text-[#f1f1ed]">
              Ecosystem Index
            </h1>
            <p className="text-[13.5px] text-[#949494] mt-2">
              Browse, filter, sort, and export every mapped company, investor, project, and capital link.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-4 py-2 border border-[#343434] text-[#f1f1ed] hover:border-[#e8ff00] hover:text-[#e8ff00] font-mono-tabular text-[11px] tracking-[0.08em] flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            EXPORT CSV
          </button>
        </header>

        {/* Controls row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center border border-[#2c2c2a]">
            <button
              type="button"
              aria-pressed={subTab === 'entities'}
              onClick={() => {
                setSubTab('entities');
                setPage(1);
              }}
              className={`px-4 py-2 font-mono-tabular text-[11px] tracking-[0.1em] cursor-pointer transition-colors ${
                subTab === 'entities'
                  ? 'bg-[#e8ff00] text-[#080808] font-semibold'
                  : 'text-[#949494] hover:text-[#f1f1ed]'
              }`}
            >
              ENTITIES ({entities.length})
            </button>
            <button
              type="button"
              aria-pressed={subTab === 'links'}
              onClick={() => {
                setSubTab('links');
                setPage(1);
              }}
              className={`px-4 py-2 font-mono-tabular text-[11px] tracking-[0.1em] cursor-pointer transition-colors ${
                subTab === 'links'
                  ? 'bg-[#e8ff00] text-[#080808] font-semibold'
                  : 'text-[#949494] hover:text-[#f1f1ed]'
              }`}
            >
              RELATIONSHIPS & FLOWS ({relationships.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center border border-[#2c2c2a] bg-[#0e0e0d] px-2.5 h-9 gap-2">
              <Search className="w-3.5 h-3.5 text-[#5c5c5a]" />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Filter table..."
                aria-label="Filter index table"
                className="bg-transparent text-[12px] font-mono-tabular text-[#f1f1ed] placeholder:text-[#5c5c5a] outline-none w-44 md:w-56"
              />
            </div>

            {subTab === 'entities' ? (
              <select
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value as 'all' | EntityType);
                  setPage(1);
                }}
                aria-label="Filter by entity type"
                className="h-9 px-3 border border-[#2c2c2a] bg-[#0e0e0d] text-[#f1f1ed] font-mono-tabular text-[11px] outline-none cursor-pointer"
              >
                <option value="all">All types</option>
                {(Object.keys(ENTITY_META) as EntityType[]).map((t) => (
                  <option key={t} value={t}>
                    {ENTITY_META[t].plural}
                  </option>
                ))}
              </select>
            ) : (
              <select
                value={relFilter}
                onChange={(e) => {
                  setRelFilter(e.target.value as 'all' | RelationType);
                  setPage(1);
                }}
                aria-label="Filter by relationship type"
                className="h-9 px-3 border border-[#2c2c2a] bg-[#0e0e0d] text-[#f1f1ed] font-mono-tabular text-[11px] outline-none cursor-pointer"
              >
                <option value="all">All relationships</option>
                {(Object.keys(RELATION_META) as RelationType[]).map((t) => (
                  <option key={t} value={t}>
                    {RELATION_META[t].label}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Table */}
        <div className="border border-[#1f1f1e] bg-[#0e0e0d]/70 overflow-x-auto">
          {subTab === 'entities' ? (
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="border-b border-[#2c2c2a] font-mono-tabular text-[10px] tracking-[0.1em] text-[#7c7c78]">
                  <th className="py-3 px-4">
                    <button type="button" onClick={() => toggleESort('name')} className="flex items-center gap-1 cursor-pointer hover:text-[#f1f1ed]">
                      ENTITY <SortIcon active={eSort.key === 'name'} dir={eSort.dir} />
                    </button>
                  </th>
                  <th className="py-3 px-3">
                    <button type="button" onClick={() => toggleESort('type')} className="flex items-center gap-1 cursor-pointer hover:text-[#f1f1ed]">
                      TYPE <SortIcon active={eSort.key === 'type'} dir={eSort.dir} />
                    </button>
                  </th>
                  <th className="py-3 px-3">
                    <button type="button" onClick={() => toggleESort('sector')} className="flex items-center gap-1 cursor-pointer hover:text-[#f1f1ed]">
                      SECTOR <SortIcon active={eSort.key === 'sector'} dir={eSort.dir} />
                    </button>
                  </th>
                  <th className="py-3 px-3">COUNTRY</th>
                  <th className="py-3 px-3 text-right">
                    <button type="button" onClick={() => toggleESort('valueUsdB')} className="inline-flex items-center gap-1 cursor-pointer hover:text-[#f1f1ed]">
                      SCALE <SortIcon active={eSort.key === 'valueUsdB'} dir={eSort.dir} />
                    </button>
                  </th>
                  <th className="py-3 px-3 text-right">
                    <button type="button" onClick={() => toggleESort('totalFlowUsdB')} className="inline-flex items-center gap-1 cursor-pointer hover:text-[#f1f1ed]">
                      FLOWS <SortIcon active={eSort.key === 'totalFlowUsdB'} dir={eSort.dir} />
                    </button>
                  </th>
                  <th className="py-3 px-4 text-right">
                    <button type="button" onClick={() => toggleESort('degree')} className="inline-flex items-center gap-1 cursor-pointer hover:text-[#f1f1ed]">
                      LINKS <SortIcon active={eSort.key === 'degree'} dir={eSort.dir} />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1f1f1e] text-[12.5px]">
                {filteredEntities.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center font-mono-tabular text-[12px] text-[#7c7c78]">
                      No entities match your filter criteria.
                    </td>
                  </tr>
                ) : (
                  pagedEntities.map((e) => {
                    const meta = ENTITY_META[e.type];
                    const m = metrics[e.id];
                    return (
                      <tr
                        key={e.id}
                        onClick={() => onJumpToEntity(e.id)}
                        className="hover:bg-[#171715] cursor-pointer transition-colors"
                      >
                        <td className="py-2.5 px-4">
                          <div className="font-medium text-[#f1f1ed]">{e.name}</div>
                          <div className="font-mono-tabular text-[10px] text-[#7c7c78]">
                            {e.ticker ? `${e.ticker} · ` : ''}{e.roleTag ?? meta.label}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-mono-tabular text-[11px]" style={{ color: meta.color }}>
                          {meta.label}
                        </td>
                        <td className="py-2.5 px-3 text-[#c9c9c3]">{SECTOR_META[e.sector].short}</td>
                        <td className="py-2.5 px-3 text-[#949494]">{e.country}</td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular text-[#c9c9c3]">
                          {formatUsdB(e.valueUsdB)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular text-[#e8ff00]">
                          {formatUsdB(m?.totalFlowUsdB ?? 0)}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono-tabular text-[#f1f1ed]">
                          {m?.degree ?? 0}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="border-b border-[#2c2c2a] font-mono-tabular text-[10px] tracking-[0.1em] text-[#7c7c78]">
                  <th className="py-3 px-4">
                    <button type="button" onClick={() => toggleRSort('source')} className="flex items-center gap-1 cursor-pointer hover:text-[#f1f1ed]">
                      SOURCE <SortIcon active={rSort.key === 'source'} dir={rSort.dir} />
                    </button>
                  </th>
                  <th className="py-3 px-3">
                    <button type="button" onClick={() => toggleRSort('target')} className="flex items-center gap-1 cursor-pointer hover:text-[#f1f1ed]">
                      TARGET <SortIcon active={rSort.key === 'target'} dir={rSort.dir} />
                    </button>
                  </th>
                  <th className="py-3 px-3">
                    <button type="button" onClick={() => toggleRSort('type')} className="flex items-center gap-1 cursor-pointer hover:text-[#f1f1ed]">
                      RELATION <SortIcon active={rSort.key === 'type'} dir={rSort.dir} />
                    </button>
                  </th>
                  <th className="py-3 px-3">LABEL</th>
                  <th className="py-3 px-3 text-right">
                    <button type="button" onClick={() => toggleRSort('valueUsdB')} className="inline-flex items-center gap-1 cursor-pointer hover:text-[#f1f1ed]">
                      VALUE <SortIcon active={rSort.key === 'valueUsdB'} dir={rSort.dir} />
                    </button>
                  </th>
                  <th className="py-3 px-4">
                    <button type="button" onClick={() => toggleRSort('verification')} className="flex items-center gap-1 cursor-pointer hover:text-[#f1f1ed]">
                      SOURCE BASIS <SortIcon active={rSort.key === 'verification'} dir={rSort.dir} />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1f1f1e] text-[12.5px]">
                {filteredLinks.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center font-mono-tabular text-[12px] text-[#7c7c78]">
                      No relationships match your filter criteria.
                    </td>
                  </tr>
                ) : (
                  pagedLinks.map((r) => {
                    const rMeta = RELATION_META[r.type];
                    return (
                      <tr
                        key={r.id}
                        onClick={() => onJumpToEdge(r.id)}
                        className="hover:bg-[#171715] cursor-pointer transition-colors"
                      >
                        <td className="py-2.5 px-4 text-[#f1f1ed] font-medium">
                          {byId.get(r.source)?.shortName ?? r.source}
                        </td>
                        <td className="py-2.5 px-3 text-[#f1f1ed]">
                          {byId.get(r.target)?.shortName ?? r.target}
                        </td>
                        <td className="py-2.5 px-3 font-mono-tabular text-[11px]" style={{ color: rMeta.color }}>
                          {rMeta.label}
                        </td>
                        <td className="py-2.5 px-3 text-[#c9c9c3]">{r.label}</td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular text-[#e8ff00]">
                          {formatUsdB(r.valueUsdB)}
                        </td>
                        <td className="py-2.5 px-4 font-mono-tabular text-[10.5px] text-[#949494]">
                          {r.verification === 'primary' ? 'Solid · Filing' : 'Dashed · Reported'}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination bar */}
        {activeTotal > PAGE_SIZE && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 font-mono-tabular text-[11px] text-[#949494]">
            <span>
              SHOWING {pageStart + 1}–{Math.min(pageStart + PAGE_SIZE, activeTotal)} OF {activeTotal}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 border border-[#2c2c2a] text-[#f1f1ed] disabled:opacity-35 hover:border-[#e8ff00] cursor-pointer disabled:cursor-default"
              >
                PREV
              </button>
              <span className="px-2 text-[#f1f1ed]">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 border border-[#2c2c2a] text-[#f1f1ed] disabled:opacity-35 hover:border-[#e8ff00] cursor-pointer disabled:cursor-default"
              >
                NEXT
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
};
