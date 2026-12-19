import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import {
  CaseFile,
  ENTITY_META,
  EntityType,
  OriginType,
  RELATION_META,
  RelationType,
} from '../types/ecosystem';

interface LeftRailProps {
  open: boolean;
  onToggleOpen: () => void;
  caseFiles: CaseFile[];
  activeCaseId: string | null;
  onSelectCase: (id: string | null) => void;
  onOpenPaper: () => void;
  entityTypeCounts: Record<EntityType, number>;
  highlightedType: EntityType | null;
  onToggleType: (type: EntityType) => void;
  activeRelations: Set<RelationType>;
  onToggleRelation: (type: RelationType) => void;
  originFilter: 'all' | OriginType;
  onChangeOrigin: (origin: 'all' | OriginType) => void;
  verificationFilter: 'all' | 'primary' | 'reported';
  onChangeVerification: (v: 'all' | 'primary' | 'reported') => void;
  minValueUsdB: number;
  onChangeMinValue: (val: number) => void;
  onResetFilters: () => void;
  hasActiveFilters: boolean;
}

const ENTITY_ORDER: EntityType[] = [
  'company',
  'soe',
  'foreign',
  'fund',
  'contractor',
  'project',
  'family',
  'gov',
];

const RELATION_ORDER: RelationType[] = [
  'ownership',
  'subsidiary',
  'capital',
  'supply',
  'contract',
  'partner',
  'control',
];

export const LeftRail: React.FC<LeftRailProps> = ({
  open,
  onToggleOpen,
  caseFiles,
  activeCaseId,
  onSelectCase,
  onOpenPaper,
  entityTypeCounts,
  highlightedType,
  onToggleType,
  activeRelations,
  onToggleRelation,
  originFilter,
  onChangeOrigin,
  verificationFilter,
  onChangeVerification,
  minValueUsdB,
  onChangeMinValue,
  onResetFilters,
  hasActiveFilters,
}) => {
  const [tab, setTab] = useState<'cases' | 'filter'>('cases');

  if (!open) {
    return (
      <button
        type="button"
        onClick={onToggleOpen}
        aria-label="Open case files and filters"
        className="fixed left-3 top-20 z-30 border border-[#343434] bg-[#0e0e0d]/92 px-2.5 py-2 font-mono-tabular text-[10px] tracking-[0.12em] text-[#f1f1ed] hover:border-[#e8ff00] hover:text-[#e8ff00] flex items-center gap-1.5 cursor-pointer transition-colors"
      >
        <span>FILES</span>
        <ChevronRight className="w-3.5 h-3.5" />
      </button>
    );
  }

  return (
    <aside
      aria-label="Filter network"
      className="fixed left-3 md:left-4 top-[74px] bottom-[92px] z-30 w-[232px] flex flex-col border border-[#1f1f1e] bg-[#0e0e0d]/90 backdrop-blur-md"
    >
      {/* Tab switcher */}
      <div className="flex items-center border-b border-[#1f1f1e] shrink-0">
        <button
          type="button"
          aria-pressed={tab === 'cases'}
          onClick={() => setTab('cases')}
          className={`flex-1 py-2.5 font-mono-tabular text-[10px] tracking-[0.12em] cursor-pointer transition-colors ${
            tab === 'cases'
              ? 'text-[#080808] bg-[#e8ff00] font-semibold'
              : 'text-[#949494] hover:text-[#f1f1ed]'
          }`}
        >
          CASE FILES
        </button>
        <button
          type="button"
          aria-pressed={tab === 'filter'}
          onClick={() => setTab('filter')}
          className={`flex-1 py-2.5 font-mono-tabular text-[10px] tracking-[0.12em] cursor-pointer transition-colors ${
            tab === 'filter'
              ? 'text-[#080808] bg-[#e8ff00] font-semibold'
              : 'text-[#949494] hover:text-[#f1f1ed]'
          }`}
        >
          FILTER
        </button>
        <button
          type="button"
          onClick={onToggleOpen}
          aria-label="Collapse left panel"
          className="px-2 py-2.5 text-[#5c5c5a] hover:text-[#f1f1ed] border-l border-[#1f1f1e] cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Scrollable panel body */}
      <div className="flex-1 overflow-y-auto scroll-quiet">
        {tab === 'cases' ? (
          <div className="p-2.5 flex flex-col gap-0.5">
            {caseFiles.map((cf) => {
              const active = activeCaseId === cf.id;
              return (
                <button
                  key={cf.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectCase(active ? null : cf.id)}
                  className={`w-full px-2.5 py-2 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1f1f1d] text-[#e8ff00]'
                      : 'text-[#d4d4ce] hover:bg-[#161614] hover:text-[#f1f1ed]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`font-mono-tabular text-[10px] shrink-0 ${
                        active ? 'text-[#e8ff00]' : 'text-[#5c5c5a]'
                      }`}
                    >
                      {cf.index}
                    </span>
                    <span className="text-[12.5px] font-medium truncate">{cf.shortTitle}</span>
                  </span>
                  {active && <span className="font-mono-tabular text-[10px] shrink-0">→</span>}
                </button>
              );
            })}

            {activeCaseId && (
              <div className="mt-2.5 pt-2.5 border-t border-[#1f1f1e] flex flex-col gap-1.5 px-1">
                <button
                  type="button"
                  onClick={onOpenPaper}
                  className="w-full py-2 px-2.5 bg-[#ecebe4] text-[#141412] font-mono-tabular text-[10px] font-medium tracking-[0.08em] hover:bg-white transition-colors cursor-pointer flex items-center justify-between"
                >
                  <span>READ DOSSIER PAPER</span>
                  <span aria-hidden="true">↗</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectCase(null)}
                  className="w-full py-1.5 px-2.5 border border-[#343434] text-[#949494] hover:text-[#f1f1ed] font-mono-tabular text-[10px] tracking-[0.08em] cursor-pointer transition-colors"
                >
                  Clear case filter
                </button>
              </div>
            )}

            <p className="px-2.5 pt-4 pb-2 text-[11px] leading-relaxed text-[#7c7c78] border-t border-[#1f1f1e] mt-3">
              Each file isolates one industrial story from the ecosystem. Select one, then pull out
              the dossier paper to read the capital flows and sources.
            </p>
          </div>
        ) : (
          <div className="p-3 flex flex-col gap-5">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="w-full py-1.5 px-2.5 border border-[#343434] text-[#e8ff00] hover:border-[#e8ff00] font-mono-tabular text-[10px] tracking-[0.08em] flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                RESET ALL FILTERS
              </button>
            )}

            {/* Highlight entity type */}
            <section>
              <h3 className="font-mono-tabular text-[9.5px] tracking-[0.14em] text-[#7c7c78] mb-2">
                HIGHLIGHT A TYPE
              </h3>
              <div className="flex flex-col gap-0.5">
                {ENTITY_ORDER.map((type) => {
                  const meta = ENTITY_META[type];
                  const active = highlightedType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onToggleType(type)}
                      className={`w-full px-2 py-1.5 flex items-center justify-between text-left transition-colors cursor-pointer ${
                        active ? 'bg-[#1f1f1d] text-[#f1f1ed]' : 'text-[#b6b6b0] hover:bg-[#161614]'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{
                            backgroundColor: meta.color,
                            opacity: highlightedType && !active ? 0.35 : 1,
                          }}
                        />
                        <span className="text-[11.5px] truncate">{meta.plural}</span>
                      </span>
                      <span className="font-mono-tabular text-[10px] text-[#7c7c78]">
                        {entityTypeCounts[type]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Relationship flows */}
            <section className="pt-3 border-t border-[#1f1f1e]">
              <h3 className="font-mono-tabular text-[9.5px] tracking-[0.14em] text-[#7c7c78] mb-2">
                RELATIONSHIP TYPES
              </h3>
              <div className="flex flex-col gap-1">
                {RELATION_ORDER.map((type) => {
                  const meta = RELATION_META[type];
                  const enabled = activeRelations.size === 0 || activeRelations.has(type);
                  return (
                    <button
                      key={type}
                      type="button"
                      aria-pressed={activeRelations.has(type)}
                      onClick={() => onToggleRelation(type)}
                      className={`w-full px-2 py-1 flex items-center gap-2 text-left text-[11px] transition-opacity cursor-pointer ${
                        enabled ? 'opacity-100 text-[#d4d4ce] hover:text-[#f1f1ed]' : 'opacity-35 text-[#7c7c78]'
                      }`}
                    >
                      <span
                        className="w-4 h-[2px] shrink-0"
                        style={{ backgroundColor: meta.color }}
                      />
                      <span className="truncate">{meta.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Origin */}
            <section className="pt-3 border-t border-[#1f1f1e]">
              <h3 className="font-mono-tabular text-[9.5px] tracking-[0.14em] text-[#7c7c78] mb-2">
                ENTITY ORIGIN
              </h3>
              <div className="grid grid-cols-2 gap-1">
                {(['all', 'national', 'soe', 'foreign'] as const).map((o) => {
                  const labels = { all: 'ALL', national: 'PRIVATE', soe: 'BUMN', foreign: 'FOREIGN' };
                  const active = originFilter === o;
                  return (
                    <button
                      key={o}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onChangeOrigin(o)}
                      className={`py-1.5 font-mono-tabular text-[9.5px] tracking-[0.08em] border cursor-pointer transition-colors ${
                        active
                          ? 'border-[#e8ff00] text-[#e8ff00] bg-[#1a1a16]'
                          : 'border-[#252523] text-[#949494] hover:text-[#f1f1ed]'
                      }`}
                    >
                      {labels[o]}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Verification */}
            <section className="pt-3 border-t border-[#1f1f1e]">
              <h3 className="font-mono-tabular text-[9.5px] tracking-[0.14em] text-[#7c7c78] mb-2">
                SOURCE LINE STYLE
              </h3>
              <div className="flex flex-col gap-1">
                {[
                  { id: 'all' as const, label: 'All records', line: 'both' },
                  { id: 'primary' as const, label: 'Primary filing (solid)', line: 'solid' },
                  { id: 'reported' as const, label: 'Reported / est. (dashed)', line: 'dashed' },
                ].map((opt) => {
                  const active = verificationFilter === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onChangeVerification(opt.id)}
                      className={`px-2 py-1.5 text-left text-[11px] flex items-center gap-2 border cursor-pointer transition-colors ${
                        active
                          ? 'border-[#e8ff00] text-[#f1f1ed] bg-[#181815]'
                          : 'border-transparent text-[#949494] hover:text-[#f1f1ed]'
                      }`}
                    >
                      {opt.line === 'solid' && <span className="w-4 border-t border-[#f1f1ed]" />}
                      {opt.line === 'dashed' && (
                        <span className="w-4 border-t border-dashed border-[#f1f1ed]" />
                      )}
                      {opt.line === 'both' && <span className="w-4 border-t border-[#949494]" />}
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Minimum value slider */}
            <section className="pt-3 border-t border-[#1f1f1e]">
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="min-flow-range"
                  className="font-mono-tabular text-[9.5px] tracking-[0.14em] text-[#7c7c78]"
                >
                  MIN LINK VALUE
                </label>
                <span className="font-mono-tabular text-[10px] text-[#e8ff00]">
                  {minValueUsdB === 0 ? 'ANY' : `≥ $${minValueUsdB.toFixed(1)}B`}
                </span>
              </div>
              <input
                id="min-flow-range"
                type="range"
                min={0}
                max={10}
                step={0.5}
                value={minValueUsdB}
                onChange={(e) => onChangeMinValue(parseFloat(e.target.value))}
                className="w-full accent-[#e8ff00] cursor-pointer"
              />
            </section>
          </div>
        )}
      </div>
    </aside>
  );
};
