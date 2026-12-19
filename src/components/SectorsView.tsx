import React, { useMemo, useState } from 'react';
import { Entity, Relationship, SECTOR_META, SectorId } from '../types/ecosystem';
import { computeSectorAnalytics, formatUsdB } from '../utils/graphAnalytics';

interface SectorsViewProps {
  entities: Entity[];
  relationships: Relationship[];
  onJumpToEntity: (entityId: string) => void;
}

export const SectorsView: React.FC<SectorsViewProps> = ({
  entities,
  relationships,
  onJumpToEntity,
}) => {
  const { sectors, matrix } = useMemo(
    () => computeSectorAnalytics(entities, relationships),
    [entities, relationships],
  );
  const sectorIds = useMemo(() => Object.keys(SECTOR_META) as SectorId[], []);
  const [hoveredCell, setHoveredCell] = useState<{ from: SectorId; to: SectorId } | null>(null);

  const maxMatrixVal = useMemo(() => {
    let max = 1;
    for (const s of sectorIds) {
      for (const t of sectorIds) {
        if (matrix[s][t] > max) max = matrix[s][t];
      }
    }
    return max;
  }, [matrix, sectorIds]);

  const totalOrigin = useMemo(
    () => ({
      soe: entities.filter((e) => e.origin === 'soe').length,
      national: entities.filter((e) => e.origin === 'national').length,
      foreign: entities.filter((e) => e.origin === 'foreign').length,
    }),
    [entities],
  );

  return (
    <main className="fixed inset-0 pt-20 pb-10 px-4 md:px-8 overflow-y-auto scroll-quiet bg-[#080808]">
      <div className="max-w-7xl mx-auto flex flex-col gap-10">
        {/* Heading */}
        <header className="flex flex-wrap items-end justify-between gap-6 border-b border-[#1f1f1e] pb-6">
          <div>
            <div className="font-mono-tabular text-[10px] tracking-[0.14em] text-[#7c7c78] mb-2">
              ANALYTICS / CAPITAL CIRCULATION
            </div>
            <h1 className="text-[32px] md:text-[42px] font-normal leading-[1.06] tracking-[-0.02em] text-[#f1f1ed]">
              Sector Flow Matrix
            </h1>
            <p className="text-[13.5px] text-[#949494] mt-2 max-w-2xl">
              Compare how equity, loans, supply chains, and contracts circulate between Indonesia’s
              eight core industrial sectors—and how ownership splits between state enterprises,
              private conglomerates, and foreign multinationals.
            </p>
          </div>
          <div className="flex items-center gap-6 font-mono-tabular">
            <div>
              <div className="text-[22px] text-[#4f9dff] leading-none">{totalOrigin.soe}</div>
              <div className="text-[9.5px] text-[#7c7c78] mt-1">STATE (BUMN)</div>
            </div>
            <div>
              <div className="text-[22px] text-[#e8ff00] leading-none">{totalOrigin.national}</div>
              <div className="text-[9.5px] text-[#7c7c78] mt-1">NATIONAL PRIV.</div>
            </div>
            <div>
              <div className="text-[22px] text-[#b48cff] leading-none">{totalOrigin.foreign}</div>
              <div className="text-[9.5px] text-[#7c7c78] mt-1">INTERNATIONAL</div>
            </div>
          </div>
        </header>

        {/* Cross-sector flow heatmap matrix */}
        <section className="flex flex-col gap-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-mono-tabular text-[11px] tracking-[0.12em] text-[#e8ff00]">
              01 · SECTOR-TO-SECTOR CAPITAL FLOW MATRIX (ROW → COLUMN)
            </h2>
            <span className="font-mono-tabular text-[11px] text-[#949494] min-h-[16px]">
              {hoveredCell
                ? `${SECTOR_META[hoveredCell.from].short} → ${SECTOR_META[hoveredCell.to].short}: ${formatUsdB(matrix[hoveredCell.from][hoveredCell.to])}`
                : 'Hover any cell to inspect tracked cross-sector flow'}
            </span>
          </div>

          <div className="border border-[#1f1f1e] bg-[#0e0e0d] overflow-x-auto p-4">
            <table className="w-full min-w-[700px] border-separate border-spacing-1">
              <thead>
                <tr>
                  <th className="w-32 text-left font-mono-tabular text-[9.5px] text-[#5c5c5a] pb-2">
                    FROM \ TO
                  </th>
                  {sectorIds.map((t) => (
                    <th
                      key={t}
                      className="text-center font-mono-tabular text-[9.5px] tracking-[0.06em] pb-2"
                      style={{ color: SECTOR_META[t].color }}
                    >
                      {SECTOR_META[t].short.toUpperCase()}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sectorIds.map((s) => (
                  <tr key={s}>
                    <th
                      className="text-left font-mono-tabular text-[10px] pr-2 py-1"
                      style={{ color: SECTOR_META[s].color }}
                    >
                      {SECTOR_META[s].short.toUpperCase()}
                    </th>
                    {sectorIds.map((t) => {
                      const val = matrix[s][t];
                      const intensity = val > 0 ? Math.min(1, Math.sqrt(val / maxMatrixVal)) : 0;
                      const isHovered = hoveredCell?.from === s && hoveredCell?.to === t;
                      return (
                        <td
                          key={t}
                          onMouseEnter={() => setHoveredCell({ from: s, to: t })}
                          onMouseLeave={() => setHoveredCell(null)}
                          className="h-11 text-center font-mono-tabular text-[10px] transition-colors cursor-default"
                          style={{
                            backgroundColor:
                              val > 0
                                ? `rgba(232, 255, 0, ${0.08 + intensity * 0.72})`
                                : '#131311',
                            color: intensity > 0.5 ? '#080808' : val > 0 ? '#f1f1ed' : '#343434',
                            outline: isHovered ? '1px solid #ffffff' : 'none',
                          }}
                        >
                          {val > 0 ? formatUsdB(val) : '—'}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Sector breakdown grid */}
        <section className="flex flex-col gap-4">
          <h2 className="font-mono-tabular text-[11px] tracking-[0.12em] text-[#e8ff00]">
            02 · SECTOR OWNERSHIP & FLOW BREAKDOWN
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sectors.map((sec) => {
              const totalEntities = sec.entityCount || 1;
              const soePct = (sec.soeCount / totalEntities) * 100;
              const natPct = (sec.nationalCount / totalEntities) * 100;
              const forPct = (sec.foreignCount / totalEntities) * 100;
              const gross = sec.internalFlowUsdB + sec.inflowUsdB + sec.outflowUsdB;
              return (
                <div
                  key={sec.sector}
                  className="border border-[#1f1f1e] bg-[#0e0e0d] p-5 flex flex-col gap-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div
                        className="font-mono-tabular text-[10px] tracking-[0.12em]"
                        style={{ color: sec.color }}
                      >
                        {sec.label.toUpperCase()}
                      </div>
                      <div className="font-mono-tabular text-[26px] text-[#f1f1ed] leading-none mt-1.5">
                        {formatUsdB(gross)}
                      </div>
                      <div className="font-mono-tabular text-[9.5px] text-[#7c7c78] mt-1">
                        gross linked flows across {sec.entityCount} entities
                      </div>
                    </div>
                    <div className="text-right font-mono-tabular text-[10px] text-[#949494]">
                      <div>IN {formatUsdB(sec.inflowUsdB)}</div>
                      <div>OUT {formatUsdB(sec.outflowUsdB)}</div>
                      <div>INT {formatUsdB(sec.internalFlowUsdB)}</div>
                    </div>
                  </div>

                  {/* Origin composition bar */}
                  <div>
                    <div className="h-2 w-full flex overflow-hidden bg-[#191917]">
                      <div style={{ width: `${soePct}%`, backgroundColor: '#4f9dff' }} />
                      <div style={{ width: `${natPct}%`, backgroundColor: '#e8ff00' }} />
                      <div style={{ width: `${forPct}%`, backgroundColor: '#b48cff' }} />
                    </div>
                    <div className="flex items-center justify-between font-mono-tabular text-[9.5px] text-[#7c7c78] mt-1.5">
                      <span>{sec.soeCount} BUMN</span>
                      <span>{sec.nationalCount} private</span>
                      <span>{sec.foreignCount} foreign</span>
                    </div>
                  </div>

                  {/* Top entities */}
                  <div className="pt-3 border-t border-[#1f1f1e] flex flex-wrap gap-x-4 gap-y-1.5">
                    {sec.topEntities.map((e) => (
                      <button
                        key={e.id}
                        type="button"
                        onClick={() => onJumpToEntity(e.id)}
                        className="font-mono-tabular text-[11px] text-[#c9c9c3] hover:text-[#e8ff00] cursor-pointer transition-colors"
                      >
                        {e.shortName ?? e.name} ↗
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
};
