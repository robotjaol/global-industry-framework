import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  ExternalLink,
  FileText,
  Newspaper,
  ShieldCheck,
  X,
} from 'lucide-react';
import { ENTITY_META, Entity, RELATION_META, Relationship, SECTOR_META } from '../types/ecosystem';
import { buildEntityDossier, RiskLevel } from '../data/dossierMedia';
import { formatUsdB } from '../utils/graphAnalytics';
import { buildValuationTrend, getTradingViewInfo } from '../utils/tradingView';
import { CompanyLogo } from './CompanyLogo';
import { playPageTurn, playStampThud } from '../utils/soundFx';

interface EntityDossierPaperProps {
  entity: Entity;
  entities: Entity[];
  relationships: Relationship[];
  onClose: () => void;
  onSelectEntity: (entityId: string) => void;
}

type EntityTab = 'profile' | 'history' | 'evidence' | 'news' | 'risk';

const RISK_STYLE: Record<RiskLevel, { bg: string; text: string; bar: string }> = {
  LOW: { bg: '#d7e2d5', text: '#1e4620', bar: '#2f6f35' },
  MODERATE: { bg: '#e6dfd0', text: '#5b4310', bar: '#9a7116' },
  ELEVATED: { bg: '#ead8cd', text: '#7d3012', bar: '#c44d1d' },
  HIGH: { bg: '#ebd0d3', text: '#8f0e22', bar: '#c8102e' },
};

export const EntityDossierPaper: React.FC<EntityDossierPaperProps> = ({
  entity,
  entities,
  relationships,
  onClose,
  onSelectEntity,
}) => {
  const [tab, setTab] = useState<EntityTab>('profile');
  const [imgFailed, setImgFailed] = useState(false);
  const [showLiveWidget, setShowLiveWidget] = useState(false);

  const byId = useMemo(() => new Map(entities.map((e) => [e.id, e])), [entities]);
  const dossier = useMemo(() => buildEntityDossier(entity), [entity]);
  const tv = useMemo(() => getTradingViewInfo(entity), [entity]);
  const trend = useMemo(() => buildValuationTrend(entity.id), [entity.id]);

  const links = useMemo(
    () =>
      relationships
        .filter((r) => r.source === entity.id || r.target === entity.id)
        .sort((a, b) => b.valueUsdB - a.valueUsdB),
    [entity.id, relationships],
  );

  useEffect(() => {
    setTab('profile');
    setImgFailed(false);
    setShowLiveWidget(false);
  }, [entity.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const switchTab = (next: EntityTab) => {
    if (next === tab) return;
    if (next === 'evidence') playStampThud();
    else playPageTurn();
    setTab(next);
  };

  // Build mini sparkline SVG polyline
  const sparkPath = useMemo(() => {
    const min = Math.min(...trend.points);
    const max = Math.max(...trend.points);
    const range = max - min || 1;
    return trend.points
      .map((val, i) => {
        const x = (i / (trend.points.length - 1)) * 220;
        const y = 38 - ((val - min) / range) * 30;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [trend.points]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Company Dossier: ${entity.name}`}
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <article
        className="paper-sheet relative w-full max-w-2xl h-full overflow-y-auto scroll-paper shadow-2xl border-l border-[#c8c4b8] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Archival industrial banner photo */}
        <div className="relative h-44 sm:h-52 w-full shrink-0 bg-[#141412] overflow-hidden border-b border-[#141412]">
          {!imgFailed ? (
            <img
              src={dossier.imageUrl}
              alt={dossier.imageCaption}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover opacity-80 grayscale-[20%] contrast-[1.06]"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#1f1f1d] to-[#0c0c0b]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/20" />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close company dossier"
            className="absolute top-4 right-4 p-2 bg-[#ecebe4]/95 text-[#141412] hover:bg-white border border-[#141412]/30 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="absolute bottom-4 left-6 right-6 flex items-end gap-4">
            <CompanyLogo entity={entity} size="lg" tone="paper" />
            <div className="min-w-0 flex-1">
              <div className="font-mono-tabular text-[10px] tracking-[0.14em] text-[#e8ff00]">
                {ENTITY_META[entity.type].label.toUpperCase()} · {SECTOR_META[entity.sector].label.toUpperCase()}
              </div>
              <h2 className="text-[24px] sm:text-[32px] font-normal leading-[1.08] tracking-[-0.02em] text-[#f1f1ed] truncate">
                {entity.name}
              </h2>
              <div className="font-mono-tabular text-[10px] text-[#ecebe4]/80 mt-0.5">
                {entity.country} · HQ {entity.hq}
                {entity.ticker ? ` · ${entity.ticker}` : ''}
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <header className="px-6 sm:px-9 pt-3 border-b border-[#141412]/25 shrink-0">
          <div role="tablist" aria-label="Company dossier tabs" className="flex items-center gap-1 sm:gap-2 overflow-x-auto">
            {(
              [
                { id: 'profile', label: 'PROFILE & MARKET' },
                { id: 'history', label: 'HISTORY' },
                { id: 'evidence', label: `EVIDENCE (${dossier.evidence.length})` },
                { id: 'news', label: `NEWS (${dossier.news.length})` },
                { id: 'risk', label: 'RISK' },
              ] as const
            ).map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => switchTab(item.id)}
                  className={`px-2.5 sm:px-3 py-2.5 font-mono-tabular text-[10px] tracking-[0.1em] whitespace-nowrap shrink-0 border-b-2 cursor-pointer transition-colors ${
                    active
                      ? 'border-[#c8102e] text-[#141412] font-semibold'
                      : 'border-transparent text-[#5d5b54] hover:text-[#141412]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </header>

        <div className="px-6 sm:px-9 py-6 flex flex-col gap-6 flex-1">
          {tab === 'profile' && (
            <>
              {/* Financial scale strip */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 border-b border-[#141412]/20 pb-5">
                <div>
                  <div className="font-mono-tabular text-[9.5px] text-[#5d5b54]">REPORTED SCALE</div>
                  <div className="font-mono-tabular text-[24px] text-[#141412] leading-tight mt-0.5">
                    {entity.valueLabel.split(' ')[0]}
                  </div>
                  <div className="text-[11px] text-[#5d5b54]">
                    {entity.valueLabel.split(' ').slice(1).join(' ')}
                  </div>
                </div>
                <div>
                  <div className="font-mono-tabular text-[9.5px] text-[#5d5b54]">MAPPED LINKS</div>
                  <div className="font-mono-tabular text-[24px] text-[#c8102e] leading-tight mt-0.5">
                    {links.length}
                  </div>
                  <div className="text-[11px] text-[#5d5b54]">active ecosystem ties</div>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <div className="font-mono-tabular text-[9.5px] text-[#5d5b54]">CLASSIFICATION</div>
                  <div className="font-mono-tabular text-[15px] font-semibold text-[#141412] mt-1.5">
                    {entity.origin === 'soe' ? 'State-Owned (BUMN)' : entity.origin === 'foreign' ? 'International' : 'National Private'}
                  </div>
                </div>
              </div>

              <p className="text-[15px] leading-[1.68] text-[#141412]">{entity.summary}</p>

              {/* Market Data & TradingView Integration */}
              {tv ? (
                <section className="border border-[#141412]/25 bg-[#f5f4ee] p-4 flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-mono-tabular text-[10px] tracking-[0.12em] text-[#c8102e] font-semibold flex items-center gap-1.5">
                        <BarChart3 className="w-3.5 h-3.5" />
                        MARKET QUOTE &amp; TRADINGVIEW · {tv.symbol}
                      </div>
                      <div className="text-[11px] text-[#5d5b54] mt-0.5">{tv.exchangeLabel}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          playPageTurn();
                          setShowLiveWidget((v) => !v);
                        }}
                        className="px-2.5 py-1.5 font-mono-tabular text-[9.5px] border border-[#141412]/30 text-[#141412] hover:bg-[#141412] hover:text-[#ecebe4] cursor-pointer transition-colors"
                      >
                        {showLiveWidget ? 'HIDE LIVE WIDGET' : 'LOAD LIVE CHART'}
                      </button>
                      <a
                        href={tv.chartUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1.5 font-mono-tabular text-[9.5px] bg-[#141412] text-[#ecebe4] hover:bg-[#c8102e] flex items-center gap-1 transition-colors"
                      >
                        <span>TRADINGVIEW</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>

                  {showLiveWidget ? (
                    <div className="border border-[#141412]/20 bg-white overflow-hidden">
                      <iframe
                        title={`${tv.symbol} live TradingView chart`}
                        src={`https://s.tradingview.com/widgetembed/?symbol=${encodeURIComponent(tv.symbol)}&interval=D&hidesidetoolbar=1&theme=light&style=2&timezone=Asia%2FJakarta`}
                        className="w-full h-64 border-0"
                        loading="lazy"
                      />
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                      <svg viewBox="0 0 220 44" className="w-48 h-11" aria-label="Indicative trend sparkline">
                        <polyline
                          fill="none"
                          stroke={trend.deltaPct >= 0 ? '#1e4620' : '#c8102e'}
                          strokeWidth="2"
                          points={sparkPath}
                        />
                      </svg>
                      <div className="text-right">
                        <div
                          className={`font-mono-tabular text-[15px] font-semibold ${
                            trend.deltaPct >= 0 ? 'text-[#1e4620]' : 'text-[#c8102e]'
                          }`}
                        >
                          {trend.deltaPct >= 0 ? `+${trend.deltaPct}%` : `${trend.deltaPct}%`} index
                        </div>
                        <div className="font-mono-tabular text-[9.5px] text-[#5d5b54]">
                          {trend.label}
                        </div>
                      </div>
                    </div>
                  )}
                </section>
              ) : (
                <section className="border border-[#141412]/20 bg-[#f5f4ee] px-4 py-3 font-mono-tabular text-[10.5px] text-[#5d5b54]">
                  Privately held / state entity (no public equity ticker). Track filings via parent holding or Ministry / annual report references below.
                </section>
              )}

              {/* Key facts */}
              {entity.keyFacts.length > 0 && (
                <section>
                  <h3 className="font-mono-tabular text-[10px] tracking-[0.14em] text-[#c8102e] font-medium mb-2">
                    KEY STRUCTURAL FACTS
                  </h3>
                  <ul className="flex flex-col gap-2 text-[13.5px] leading-relaxed text-[#2a2926]">
                    {entity.keyFacts.map((fact, i) => (
                      <li key={i} className="flex gap-2.5">
                        <span className="font-mono-tabular text-[#c8102e] text-[11px] pt-0.5">0{i + 1}</span>
                        <span>{fact}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Relationships table */}
              <section className="pt-3 border-t border-[#141412]/25">
                <h3 className="font-mono-tabular text-[10px] tracking-[0.14em] text-[#5d5b54] mb-3">
                  MAPPED COUNTERPARTIES &amp; FLOWS ({links.length})
                </h3>
                <div className="border-t border-b border-[#141412]/25 divide-y divide-[#141412]/15">
                  {links.map((r) => {
                    const isSource = r.source === entity.id;
                    const otherId = isSource ? r.target : r.source;
                    const other = byId.get(otherId);
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => {
                          playPageTurn();
                          onSelectEntity(otherId);
                        }}
                        className="w-full py-2.5 flex items-center justify-between gap-3 text-left group cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-[13px] font-medium text-[#141412] group-hover:text-[#c8102e] truncate flex items-center gap-1.5">
                            <span className="font-mono-tabular text-[10px] text-[#5d5b54]">
                              {isSource ? '→' : '←'}
                            </span>
                            <span>{other?.name ?? otherId}</span>
                          </div>
                          <div className="font-mono-tabular text-[9.5px] text-[#5d5b54]">
                            {RELATION_META[r.type].label} · {r.verification === 'primary' ? 'Filing' : 'Reported'}
                          </div>
                        </div>
                        <span className="flex items-center gap-1.5 font-mono-tabular text-[11px] font-semibold text-[#c8102e] shrink-0">
                          {formatUsdB(r.valueUsdB)}
                          <ArrowUpRight className="w-3.5 h-3.5 text-[#5d5b54] group-hover:text-[#c8102e]" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          {tab === 'history' && (
            <section className="flex flex-col gap-5">
              <div className="font-mono-tabular text-[10.5px] tracking-[0.14em] text-[#c8102e] font-medium">
                CORPORATE HISTORY &amp; MILESTONES
              </div>
              <ol className="relative border-l border-[#141412]/30 ml-2 flex flex-col gap-6 pl-6">
                {dossier.history.map((h, i) => (
                  <li key={i} className="relative">
                    <span className="absolute -left-[29px] top-1.5 w-2.5 h-2.5 rounded-full bg-[#c8102e] border-2 border-[#ecebe4]" />
                    <div className="font-mono-tabular text-[10.5px] font-semibold text-[#c8102e]">
                      {h.year}
                    </div>
                    <h4 className="text-[16px] font-semibold text-[#141412] mt-0.5">{h.title}</h4>
                    <p className="text-[13.5px] leading-relaxed text-[#2a2926] mt-1">{h.detail}</p>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {tab === 'evidence' && (
            <section className="flex flex-col gap-4">
              <div className="font-mono-tabular text-[10.5px] tracking-[0.14em] text-[#c8102e] font-medium flex items-center gap-2">
                <FileText className="w-3.5 h-3.5" />
                EVIDENCE &amp; DISCLOSURES
              </div>
              {dossier.evidence.map((ev) => (
                <div
                  key={ev.code}
                  className="border border-[#141412]/25 bg-[#f5f4ee] p-4 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tabular text-[10px] font-semibold text-[#141412]">
                      {ev.code} · {ev.type}
                    </span>
                    <span
                      className={`font-mono-tabular text-[9.5px] px-2 py-0.5 flex items-center gap-1 ${
                        ev.verified
                          ? 'bg-[#d7e2d5] text-[#1e4620]'
                          : 'bg-[#e6dfd0] text-[#5b4310]'
                      }`}
                    >
                      <ShieldCheck className="w-3 h-3" />
                      {ev.verified ? 'VERIFIED' : 'REPORTED'}
                    </span>
                  </div>
                  <h4 className="text-[15px] font-semibold text-[#141412]">{ev.title}</h4>
                  <p className="text-[13px] leading-relaxed text-[#2a2926]">{ev.excerpt}</p>
                </div>
              ))}
            </section>
          )}

          {tab === 'news' && (
            <section className="flex flex-col gap-4">
              <div className="font-mono-tabular text-[10.5px] tracking-[0.14em] text-[#c8102e] font-medium flex items-center gap-2">
                <Newspaper className="w-3.5 h-3.5" />
                DEVELOPMENTS &amp; NEWS BRIEFS
              </div>
              <div className="divide-y divide-[#141412]/20 border-t border-b border-[#141412]/20">
                {dossier.news.map((n, i) => (
                  <article key={i} className="py-4 flex flex-col gap-1.5">
                    <div className="flex items-center justify-between font-mono-tabular text-[10px] text-[#5d5b54]">
                      <span>
                        {n.date} · {n.outlet}
                      </span>
                      <span className="font-semibold text-[#c8102e]">{n.tag}</span>
                    </div>
                    <h4 className="text-[15.5px] font-semibold text-[#141412]">{n.headline}</h4>
                    <p className="text-[13px] leading-relaxed text-[#2a2926]">{n.summary}</p>
                  </article>
                ))}
              </div>
            </section>
          )}

          {tab === 'risk' && (
            <section className="flex flex-col gap-3">
              <div className="font-mono-tabular text-[10.5px] tracking-[0.14em] text-[#c8102e] font-medium flex items-center gap-2 mb-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                RISK PROFILE MATRIX
              </div>
              {dossier.risks.map((risk, i) => {
                const st = RISK_STYLE[risk.level];
                return (
                  <div
                    key={i}
                    className="border border-[#141412]/20 bg-[#f5f4ee] p-4 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="text-[15px] font-semibold text-[#141412]">{risk.category}</h4>
                      <span
                        className="font-mono-tabular text-[9.5px] font-semibold px-2 py-0.5"
                        style={{ backgroundColor: st.bg, color: st.text }}
                      >
                        {risk.level}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1 h-1.5">
                      {[1, 2, 3, 4].map((step) => (
                        <div
                          key={step}
                          style={{ backgroundColor: step <= risk.score ? st.bar : '#dcd9ce' }}
                        />
                      ))}
                    </div>
                    <p className="text-[13px] leading-relaxed text-[#2a2926]">{risk.note}</p>
                  </div>
                );
              })}
            </section>
          )}

          <footer className="mt-auto pt-4 border-t border-[#141412]/30 font-mono-tabular text-[9.5px] text-[#5d5b54]">
            {entity.sourceNote} · Photo: archival industrial illustration
          </footer>
        </div>
      </article>
    </div>
  );
};
