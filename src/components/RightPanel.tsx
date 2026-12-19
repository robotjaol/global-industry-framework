import React from 'react';
import {
  ArrowRight,
  Bookmark,
  ChevronRight,
  Crosshair,
  ExternalLink,
  FileText,
  GitBranch,
  Pin,
  X,
} from 'lucide-react';
import {
  CaseFile,
  ENTITY_META,
  Entity,
  RELATION_META,
  Relationship,
  SECTOR_META,
} from '../types/ecosystem';
import {
  EntityMetrics,
  HeadlineSegment,
  formatUsdB,
} from '../utils/graphAnalytics';
import { CompanyLogo } from './CompanyLogo';
import { getTradingViewInfo } from '../utils/tradingView';

interface RightPanelProps {
  open: boolean;
  onToggleOpen: () => void;
  entities: Entity[];
  relationships: Relationship[];
  metrics: Record<string, EntityMetrics>;
  mostConnected: Array<{ entity: Entity; metric: EntityMetrics }>;
  headline: { totalUsdB: number; segments: HeadlineSegment[] };
  verificationCounts: { primary: number; reported: number };
  selectedEntity: Entity | null;
  selectedEdge: Relationship | null;
  activeCase: CaseFile | null;
  isFocusActive: boolean;
  isPinned: boolean;
  isBookmarked: boolean;
  onSelectEntity: (id: string | null) => void;
  onSelectEdge: (id: string | null) => void;
  onOpenPaper: () => void;
  onOpenEntityPaper: () => void;
  onToggleEgoFocus: () => void;
  onTraceFlow: () => void;
  onTogglePin: (id: string) => void;
  onToggleBookmark: (id: string) => void;
  onClearSelection: () => void;
}

export const RightPanel: React.FC<RightPanelProps> = ({
  open,
  onToggleOpen,
  entities,
  relationships,
  metrics,
  mostConnected,
  headline,
  verificationCounts,
  selectedEntity,
  selectedEdge,
  activeCase,
  isFocusActive,
  isPinned,
  isBookmarked,
  onSelectEntity,
  onSelectEdge,
  onOpenPaper,
  onOpenEntityPaper,
  onToggleEgoFocus,
  onTraceFlow,
  onTogglePin,
  onToggleBookmark,
  onClearSelection,
}) => {
  const byId = React.useMemo(() => new Map(entities.map((e) => [e.id, e])), [entities]);

  if (!open) {
    return (
      <button
        type="button"
        onClick={onToggleOpen}
        aria-label="Open dossier panel"
        className="fixed right-3 top-20 z-30 border border-[#343434] bg-[#0e0e0d]/92 px-2.5 py-2 font-mono-tabular text-[10px] tracking-[0.12em] text-[#f1f1ed] hover:border-[#e8ff00] hover:text-[#e8ff00] cursor-pointer transition-colors"
      >
        DOSSIER
      </button>
    );
  }

  const renderEdgeInspector = (edge: Relationship) => {
    const src = byId.get(edge.source);
    const tgt = byId.get(edge.target);
    const rMeta = RELATION_META[edge.type];
    return (
      <div className="flex flex-col gap-5">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#1f1f1e]">
          <span className="font-mono-tabular text-[10px] tracking-[0.14em]" style={{ color: rMeta.color }}>
            LINK / {rMeta.label.toUpperCase()}
          </span>
          <button
            type="button"
            onClick={onClearSelection}
            aria-label="Close link details"
            className="text-[#949494] hover:text-[#f1f1ed] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Source -> Target */}
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => {
              onSelectEdge(null);
              if (src) onSelectEntity(src.id);
            }}
            className="text-left group cursor-pointer"
          >
            <div className="font-mono-tabular text-[10px] text-[#7c7c78] mb-0.5">ORIGIN</div>
            <div className="text-[16px] font-medium text-[#f1f1ed] group-hover:text-[#e8ff00] transition-colors flex items-center gap-2">
              {src && (
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: ENTITY_META[src.type].color }}
                />
              )}
              <span>{src?.name ?? edge.source}</span>
            </div>
          </button>

          <div className="flex items-center gap-2 py-1 pl-1">
            <span className="w-6 border-t" style={{ borderColor: rMeta.color, borderTopStyle: edge.verification === 'reported' ? 'dashed' : 'solid' }} />
            <span className="font-mono-tabular text-[10px] text-[#949494]">{rMeta.verb}</span>
          </div>

          <button
            type="button"
            onClick={() => {
              onSelectEdge(null);
              if (tgt) onSelectEntity(tgt.id);
            }}
            className="text-left group cursor-pointer"
          >
            <div className="font-mono-tabular text-[10px] text-[#7c7c78] mb-0.5">COUNTERPARTY</div>
            <div className="text-[16px] font-medium text-[#f1f1ed] group-hover:text-[#e8ff00] transition-colors flex items-center gap-2">
              {tgt && (
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: ENTITY_META[tgt.type].color }}
                />
              )}
              <span>{tgt?.name ?? edge.target}</span>
            </div>
          </button>
        </div>

        {/* Big tracked figure */}
        <div className="border-t border-b border-[#1f1f1e] py-4">
          <div className="font-mono-tabular text-[32px] font-normal tracking-tight text-[#f1f1ed] leading-none">
            {edge.stakePct ? `${edge.stakePct}%` : formatUsdB(edge.valueUsdB)}
          </div>
          <div className="font-mono-tabular text-[10.5px] text-[#949494] mt-2">
            {edge.label} · Est. scale {formatUsdB(edge.valueUsdB)}
          </div>
        </div>

        <p className="text-[13.5px] leading-relaxed text-[#d4d4ce]">{edge.description}</p>

        <dl className="grid grid-cols-2 gap-3 pt-2 border-t border-[#1f1f1e] font-mono-tabular text-[10.5px]">
          <div>
            <dt className="text-[#7c7c78] text-[9.5px] tracking-[0.1em]">TIMEFRAME</dt>
            <dd className="text-[#f1f1ed] mt-0.5">{edge.timeframe}</dd>
          </div>
          <div>
            <dt className="text-[#7c7c78] text-[9.5px] tracking-[0.1em]">VERIFICATION</dt>
            <dd className="text-[#f1f1ed] mt-0.5">
              {edge.verification === 'primary' ? 'Primary filing (solid)' : 'Reported (dashed)'}
            </dd>
          </div>
          <div className="col-span-2">
            <dt className="text-[#7c7c78] text-[9.5px] tracking-[0.1em]">SOURCE REFERENCE</dt>
            <dd className="text-[#c9c9c3] mt-0.5">{edge.citation}</dd>
          </div>
        </dl>
      </div>
    );
  };

  const renderEntityInspector = (entity: Entity) => {
    const meta = ENTITY_META[entity.type];
    const sector = SECTOR_META[entity.sector];
    const m = metrics[entity.id] ?? {
      degree: 0,
      inDegree: 0,
      outDegree: 0,
      totalFlowUsdB: 0,
      inFlowUsdB: 0,
      outFlowUsdB: 0,
    };

    const outgoing = relationships
      .filter((r) => r.source === entity.id)
      .sort((a, b) => b.valueUsdB - a.valueUsdB);
    const incoming = relationships
      .filter((r) => r.target === entity.id)
      .sort((a, b) => b.valueUsdB - a.valueUsdB);

    const maxFlow = Math.max(m.inFlowUsdB, m.outFlowUsdB, 1);

    const tv = getTradingViewInfo(entity);

    return (
      <div className="flex flex-col gap-5">
        {/* Header bar */}
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#1f1f1e]">
          <span className="font-mono-tabular text-[10px] tracking-[0.12em] flex items-center gap-2" style={{ color: meta.color }}>
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: meta.color }} />
            {meta.label.toUpperCase()}
          </span>
          <button
            type="button"
            onClick={onClearSelection}
            aria-label="Close entity details"
            className="text-[#949494] hover:text-[#f1f1ed] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Name, Logo & metadata */}
        <div>
          <div className="flex items-start gap-3">
            <CompanyLogo entity={entity} size="md" tone="dark" />
            <div className="min-w-0 flex-1">
              <h2 className="text-[22px] font-normal leading-[1.12] tracking-[-0.015em] text-[#f1f1ed] break-words">
                {entity.name}
              </h2>
              <div className="font-mono-tabular text-[10px] text-[#949494] mt-1.5">
                {entity.country} · {entity.hq}
                {entity.ticker ? ` · ${entity.ticker}` : ''} · {sector.short}
              </div>
            </div>
          </div>
          {entity.roleTag && (
            <div className="mt-2.5 font-mono-tabular text-[9.5px] tracking-[0.12em] text-[#e8ff00]/90">
              ROLE / {entity.roleTag.toUpperCase()}
            </div>
          )}
          <p className="text-[13px] leading-relaxed text-[#c9c9c3] mt-2.5">{entity.summary}</p>
        </div>

        {/* Archival dossier & TradingView CTA */}
        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={onOpenEntityPaper}
            className="w-full py-2.5 px-3.5 bg-[#ecebe4] text-[#141412] hover:bg-white font-mono-tabular text-[10.5px] font-semibold tracking-[0.08em] flex items-center justify-between cursor-pointer transition-colors"
          >
            <span className="flex items-center gap-2">
              <FileText className="w-3.5 h-3.5" />
              <span>OPEN COMPANY DOSSIER</span>
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          {tv && (
            <a
              href={tv.symbolUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-1.5 px-3 border border-[#2c2c2a] text-[#b6b6b0] hover:border-[#e8ff00] hover:text-[#e8ff00] font-mono-tabular text-[10px] tracking-[0.08em] flex items-center justify-between transition-colors"
            >
              <span>TRADINGVIEW · {tv.symbol}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>

        {/* Quick actions */}
        <div className="grid grid-cols-4 gap-1.5">
          <button
            type="button"
            aria-pressed={isFocusActive}
            onClick={onToggleEgoFocus}
            title="Isolate connected network"
            className={`py-2 px-1.5 border font-mono-tabular text-[9.5px] flex flex-col items-center gap-1 cursor-pointer transition-colors ${
              isFocusActive
                ? 'border-[#e8ff00] bg-[#1a1a16] text-[#e8ff00]'
                : 'border-[#2c2c2a] text-[#b6b6b0] hover:border-[#5c5c5a] hover:text-[#f1f1ed]'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>ISOLATE</span>
          </button>
          <button
            type="button"
            onClick={onTraceFlow}
            title="Trace upstream and downstream money flow"
            className="py-2 px-1.5 border border-[#2c2c2a] text-[#b6b6b0] hover:border-[#ffc93c] hover:text-[#ffc93c] font-mono-tabular text-[9.5px] flex flex-col items-center gap-1 cursor-pointer transition-colors"
          >
            <GitBranch className="w-3.5 h-3.5" />
            <span>TRACE</span>
          </button>
          <button
            type="button"
            aria-pressed={isPinned}
            onClick={() => onTogglePin(entity.id)}
            title="Pin node on map"
            className={`py-2 px-1.5 border font-mono-tabular text-[9.5px] flex flex-col items-center gap-1 cursor-pointer transition-colors ${
              isPinned
                ? 'border-[#e8ff00] bg-[#1a1a16] text-[#e8ff00]'
                : 'border-[#2c2c2a] text-[#b6b6b0] hover:border-[#5c5c5a] hover:text-[#f1f1ed]'
            }`}
          >
            <Pin className="w-3.5 h-3.5" />
            <span>{isPinned ? 'PINNED' : 'PIN'}</span>
          </button>
          <button
            type="button"
            aria-pressed={isBookmarked}
            onClick={() => onToggleBookmark(entity.id)}
            title="Bookmark entity"
            className={`py-2 px-1.5 border font-mono-tabular text-[9.5px] flex flex-col items-center gap-1 cursor-pointer transition-colors ${
              isBookmarked
                ? 'border-[#e8ff00] bg-[#1a1a16] text-[#e8ff00]'
                : 'border-[#2c2c2a] text-[#b6b6b0] hover:border-[#5c5c5a] hover:text-[#f1f1ed]'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>{isBookmarked ? 'SAVED' : 'SAVE'}</span>
          </button>
        </div>

        {/* Scale metrics */}
        <div className="border-t border-b border-[#1f1f1e] py-3.5 grid grid-cols-2 gap-3">
          <div>
            <div className="font-mono-tabular text-[19px] text-[#f1f1ed] leading-none">
              {entity.valueLabel.split(' ')[0]}
            </div>
            <div className="font-mono-tabular text-[9.5px] text-[#7c7c78] mt-1">
              {entity.valueLabel.split(' ').slice(1).join(' ') || 'SCALE'}
            </div>
          </div>
          <div>
            <div className="font-mono-tabular text-[19px] text-[#e8ff00] leading-none">
              {formatUsdB(m.totalFlowUsdB)}
            </div>
            <div className="font-mono-tabular text-[9.5px] text-[#7c7c78] mt-1">
              {m.degree} MAPPED LINKS
            </div>
          </div>
          <div className="col-span-2 text-[11px] text-[#949494]">{entity.scaleNote}</div>
        </div>

        {/* Flow balance bars */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between font-mono-tabular text-[10px]">
            <span className="text-[#949494]">OUTFLOW / OWNED / SUPPLIED ({m.outDegree})</span>
            <span className="text-[#f1f1ed]">{formatUsdB(m.outFlowUsdB)}</span>
          </div>
          <div className="h-1.5 bg-[#1a1a18] w-full">
            <div
              className="h-full bg-[#e8ff00]"
              style={{ width: `${Math.max(4, (m.outFlowUsdB / maxFlow) * 100)}%` }}
            />
          </div>
          <div className="flex items-center justify-between font-mono-tabular text-[10px] mt-1">
            <span className="text-[#949494]">INFLOW / BACKED BY ({m.inDegree})</span>
            <span className="text-[#f1f1ed]">{formatUsdB(m.inFlowUsdB)}</span>
          </div>
          <div className="h-1.5 bg-[#1a1a18] w-full">
            <div
              className="h-full bg-[#4f9dff]"
              style={{ width: `${Math.max(4, (m.inFlowUsdB / maxFlow) * 100)}%` }}
            />
          </div>
        </div>

        {/* Key facts */}
        {entity.keyFacts.length > 0 && (
          <div className="pt-2 border-t border-[#1f1f1e]">
            <h3 className="font-mono-tabular text-[9.5px] tracking-[0.14em] text-[#7c7c78] mb-2">
              KEY FACTS
            </h3>
            <ul className="flex flex-col gap-1.5 text-[12px] leading-relaxed text-[#c9c9c3]">
              {entity.keyFacts.map((fact, idx) => (
                <li key={idx} className="flex gap-2">
                  <span className="font-mono-tabular text-[#5c5c5a] shrink-0">0{idx + 1}</span>
                  <span>{fact}</span>
                </li>
              ))}
            </ul>
            <p className="font-mono-tabular text-[9.5px] text-[#5c5c5a] mt-2">{entity.sourceNote}</p>
          </div>
        )}

        {/* Outgoing links */}
        {outgoing.length > 0 && (
          <div className="pt-3 border-t border-[#1f1f1e]">
            <h3 className="font-mono-tabular text-[9.5px] tracking-[0.14em] text-[#7c7c78] mb-2">
              OUTGOING RELATIONSHIPS ({outgoing.length})
            </h3>
            <div className="flex flex-col divide-y divide-[#1f1f1e]">
              {outgoing.map((r) => {
                const target = byId.get(r.target);
                const rMeta = RELATION_META[r.type];
                return (
                  <div key={r.id} className="py-2 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectEntity(r.target)}
                      className="min-w-0 text-left group cursor-pointer flex-1"
                    >
                      <div className="text-[12px] text-[#f1f1ed] group-hover:text-[#e8ff00] truncate flex items-center gap-1.5">
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: target ? ENTITY_META[target.type].color : '#949494' }}
                        />
                        <span className="truncate">{target?.shortName ?? target?.name ?? r.target}</span>
                      </div>
                      <div className="font-mono-tabular text-[9.5px] mt-0.5 truncate" style={{ color: rMeta.color }}>
                        {rMeta.label}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectEntity(null);
                        onSelectEdge(r.id);
                      }}
                      className="font-mono-tabular text-[10px] text-[#c9c9c3] hover:text-[#e8ff00] px-1.5 py-0.5 border border-[#252523] shrink-0 cursor-pointer"
                    >
                      {r.label}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Incoming links */}
        {incoming.length > 0 && (
          <div className="pt-3 border-t border-[#1f1f1e]">
            <h3 className="font-mono-tabular text-[9.5px] tracking-[0.14em] text-[#7c7c78] mb-2">
              OWNED / FUNDED / SUPPLIED BY ({incoming.length})
            </h3>
            <div className="flex flex-col divide-y divide-[#1f1f1e]">
              {incoming.map((r) => {
                const source = byId.get(r.source);
                const rMeta = RELATION_META[r.type];
                return (
                  <div key={r.id} className="py-2 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectEntity(r.source)}
                      className="min-w-0 text-left group cursor-pointer flex-1"
                    >
                      <div className="text-[12px] text-[#f1f1ed] group-hover:text-[#e8ff00] truncate flex items-center gap-1.5">
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: source ? ENTITY_META[source.type].color : '#949494' }}
                        />
                        <span className="truncate">{source?.shortName ?? source?.name ?? r.source}</span>
                      </div>
                      <div className="font-mono-tabular text-[9.5px] mt-0.5 truncate" style={{ color: rMeta.color }}>
                        {rMeta.label}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectEntity(null);
                        onSelectEdge(r.id);
                      }}
                      className="font-mono-tabular text-[10px] text-[#c9c9c3] hover:text-[#e8ff00] px-1.5 py-0.5 border border-[#252523] shrink-0 cursor-pointer"
                    >
                      {r.label}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderCaseSummary = (cf: CaseFile) => {
    const members = cf.entityIds
      .map((id) => byId.get(id))
      .filter((e): e is Entity => Boolean(e));
    return (
      <div className="flex flex-col gap-5">
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#1f1f1e]">
          <span className="font-mono-tabular text-[10px] tracking-[0.14em] text-[#e8ff00]">
            CASE FILE {cf.index} / {SECTOR_META[cf.sectorFocus].short.toUpperCase()}
          </span>
          <span className="font-mono-tabular text-[9.5px] text-[#5c5c5a]">UPD {cf.updated}</span>
        </div>

        <div>
          <h2 className="text-[28px] font-normal leading-[1.1] tracking-[-0.015em] text-[#f1f1ed]">
            {cf.title}
          </h2>
          <p className="text-[13px] leading-relaxed text-[#949494] mt-2.5">{cf.subtitle}</p>
        </div>

        <div className="border-t border-b border-[#1f1f1e] py-4">
          <div className="font-mono-tabular text-[32px] font-normal text-[#f1f1ed] leading-none">
            {cf.headlineFigure}
          </div>
          <div className="font-mono-tabular text-[10.5px] text-[#949494] mt-2">
            {cf.headlineCaption}
          </div>
        </div>

        <p className="text-[13px] leading-relaxed text-[#d4d4ce]">{cf.lead}</p>

        <button
          type="button"
          onClick={onOpenPaper}
          className="w-full py-3 px-4 bg-[#ecebe4] text-[#141412] hover:bg-white font-mono-tabular text-[11px] font-semibold tracking-[0.08em] flex items-center justify-between cursor-pointer transition-colors"
        >
          <span>OPEN CASE FILE DOSSIER</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        <div className="pt-2 border-t border-[#1f1f1e]">
          <h3 className="font-mono-tabular text-[9.5px] tracking-[0.14em] text-[#7c7c78] mb-2">
            ENTITIES IN THIS FILE ({members.length})
          </h3>
          <div className="flex flex-col divide-y divide-[#1f1f1e]">
            {members.map((e) => (
              <button
                key={e.id}
                type="button"
                onClick={() => onSelectEntity(e.id)}
                className="py-2 flex items-center justify-between gap-2 text-left hover:text-[#e8ff00] text-[#d4d4ce] cursor-pointer transition-colors"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: ENTITY_META[e.type].color }}
                  />
                  <span className="text-[12px] truncate">{e.name}</span>
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-[#5c5c5a] shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderOverview = () => (
    <div className="flex flex-col gap-5">
      <div>
        <div className="flex items-center justify-between font-mono-tabular text-[10px] tracking-[0.12em] text-[#7c7c78] mb-3">
          <span>INDEX / OVERVIEW</span>
          <span>DATASET 2026</span>
        </div>
        <h1 className="text-[34px] md:text-[36px] font-normal leading-[1.06] tracking-[-0.02em] text-[#f1f1ed] [text-wrap:balance]">
          Indonesia’s Industrial Economy, Mapped.
        </h1>
        <p className="text-[13.5px] leading-relaxed text-[#b6b6b0] mt-3">
          Who owns, finances, builds, and supplies Indonesia’s national champions, state
          enterprises, and foreign joint ventures?
        </p>

        {/* Quiet inline entity / fact counts */}
        <div className="flex items-center gap-4 mt-4 pt-3 border-t border-[#1f1f1e] font-mono-tabular text-[11px] text-[#949494]">
          <span>
            <strong className="text-[#f1f1ed] font-medium">{entities.length}</strong> entities
          </span>
          <span>
            <strong className="text-[#f1f1ed] font-medium">{relationships.length}</strong> links
          </span>
          <span>
            <strong className="text-[#f1f1ed] font-medium">{verificationCounts.primary}</strong> filed
          </span>
        </div>
      </div>

      {/* Money tracked stacked bar */}
      <div className="border-t border-b border-[#1f1f1e] py-4">
        <div className="font-mono-tabular text-[32px] font-normal tracking-tight text-[#f1f1ed] leading-none">
          {formatUsdB(headline.totalUsdB)}
        </div>
        <div className="font-mono-tabular text-[10px] text-[#949494] mt-1.5 mb-3">
          tracked capital &amp; anchor deals (unique flows)
        </div>

        {/* Horizontal stacked proportional SVG bar */}
        <svg
          role="img"
          aria-label="Breakdown of capital tracked across Indonesia’s industrial ecosystem"
          viewBox="0 0 320 12"
          className="w-full h-3 block mb-3"
          preserveAspectRatio="none"
        >
          {(() => {
            let x = 0;
            const total = headline.totalUsdB || 1;
            return headline.segments.map((seg) => {
              const w = Math.max(2, (seg.valueUsdB / total) * 320);
              const rect = (
                <rect
                  key={seg.key}
                  x={x}
                  y={0}
                  width={Math.max(1, w - 1.5)}
                  height={12}
                  fill={seg.color}
                >
                  <title>{`${seg.label}: ${formatUsdB(seg.valueUsdB)}`}</title>
                </rect>
              );
              x += w;
              return rect;
            });
          })()}
        </svg>

        <ul className="flex flex-col gap-1.5">
          {headline.segments.map((seg) => (
            <li key={seg.key} className="flex items-center justify-between gap-2 text-[11px]">
              <span className="flex items-center gap-2 min-w-0 text-[#c9c9c3]">
                <span
                  className="w-2 h-2 shrink-0"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="truncate">{seg.label}</span>
              </span>
              <span className="font-mono-tabular text-[#f1f1ed] shrink-0">
                {formatUsdB(seg.valueUsdB)}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Explanatory prose */}
      <div className="flex flex-col gap-2.5 text-[12px] leading-relaxed text-[#949494]">
        <p>
          Every node is an organization or flagship project, coloured by role: national
          conglomerates, state enterprises (BUMN), foreign multinationals, banks, contractors, and
          controlling families.
        </p>
        <p>
          Solid lines denote primary disclosures such as IDX filings or annual reports (
          {verificationCounts.primary}). Dashed lines denote reported supply chains or market
          estimates ({verificationCounts.reported}).
        </p>
      </div>

      {/* Most connected hubs */}
      <div className="pt-3 border-t border-[#1f1f1e]">
        <div className="flex items-center justify-between font-mono-tabular text-[10px] tracking-[0.12em] text-[#7c7c78] mb-2.5">
          <span>MOST CONNECTED</span>
          <span>LINKS</span>
        </div>
        <div className="flex flex-col divide-y divide-[#1f1f1e]">
          {mostConnected.map(({ entity, metric }) => {
            const meta = ENTITY_META[entity.type];
            return (
              <button
                key={entity.id}
                type="button"
                onClick={() => onSelectEntity(entity.id)}
                className="py-2 flex items-center justify-between gap-2 text-left group cursor-pointer"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <CompanyLogo entity={entity} size="sm" tone="dark" />
                  <span className="text-[12.5px] text-[#e2e2da] group-hover:text-[#e8ff00] truncate transition-colors">
                    {entity.shortName ?? entity.name}
                  </span>
                </span>
                <span className="flex items-center gap-2 shrink-0 font-mono-tabular text-[10px]">
                  <span className="text-[#f1f1ed]">{metric.degree}</span>
                  <span className="text-[#5c5c5a] hidden sm:inline w-[72px] text-right truncate">
                    {entity.sector.toUpperCase()}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <aside
      aria-label="Entity and overview dossier"
      className="fixed right-3 md:right-4 top-[74px] bottom-[92px] z-30 w-[328px] md:w-[356px] flex flex-col border border-[#1f1f1e] bg-[#0e0e0d]/92 backdrop-blur-md"
    >
      <div className="flex-1 overflow-y-auto scroll-quiet p-5">
        {selectedEdge
          ? renderEdgeInspector(selectedEdge)
          : selectedEntity
            ? renderEntityInspector(selectedEntity)
            : activeCase
              ? renderCaseSummary(activeCase)
              : renderOverview()}
      </div>
      <div className="px-5 py-2 border-t border-[#1f1f1e] flex items-center justify-between shrink-0">
        <span className="font-mono-tabular text-[9.5px] text-[#5c5c5a]">
          Click node or edge to inspect
        </span>
        <button
          type="button"
          onClick={onToggleOpen}
          className="font-mono-tabular text-[9.5px] text-[#7c7c78] hover:text-[#f1f1ed] cursor-pointer"
        >
          HIDE
        </button>
      </div>
    </aside>
  );
};
