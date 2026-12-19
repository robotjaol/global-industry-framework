import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  ExternalLink,
  FileText,
  Newspaper,
  ShieldCheck,
  X,
} from 'lucide-react';
import { CaseFile, ENTITY_META, Entity, SECTOR_META } from '../types/ecosystem';
import { getDossierEnrichment, RiskLevel } from '../data/dossierMedia';
import { CompanyLogo } from './CompanyLogo';
import { getTradingViewInfo } from '../utils/tradingView';
import { playPageTurn, playStampThud } from '../utils/soundFx';

interface CaseFilePaperProps {
  caseFile: CaseFile;
  entities: Entity[];
  onClose: () => void;
  onSelectEntity: (entityId: string) => void;
}

type PaperTab = 'overview' | 'history' | 'evidence' | 'news' | 'risk';

const RISK_STYLE: Record<RiskLevel, { bg: string; text: string; bar: string }> = {
  LOW: { bg: '#d7e2d5', text: '#1e4620', bar: '#2f6f35' },
  MODERATE: { bg: '#e6dfd0', text: '#5b4310', bar: '#9a7116' },
  ELEVATED: { bg: '#ead8cd', text: '#7d3012', bar: '#c44d1d' },
  HIGH: { bg: '#ebd0d3', text: '#8f0e22', bar: '#c8102e' },
};

export const CaseFilePaper: React.FC<CaseFilePaperProps> = ({
  caseFile,
  entities,
  onClose,
  onSelectEntity,
}) => {
  const [tab, setTab] = useState<PaperTab>('overview');
  const [imgFailed, setImgFailed] = useState(false);

  const enrichment = React.useMemo(
    () => getDossierEnrichment(caseFile.id, caseFile.sectorFocus),
    [caseFile],
  );

  const members = React.useMemo(
    () =>
      caseFile.entityIds
        .map((id) => entities.find((e) => e.id === id))
        .filter((e): e is Entity => Boolean(e)),
    [caseFile, entities],
  );

  useEffect(() => {
    setTab('overview');
    setImgFailed(false);
  }, [caseFile.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const switchTab = (next: PaperTab) => {
    if (next === tab) return;
    if (next === 'evidence') playStampThud();
    else playPageTurn();
    setTab(next);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Case File ${caseFile.index}: ${caseFile.title}`}
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <article
        className="paper-sheet relative w-full max-w-2xl h-full overflow-y-auto scroll-paper shadow-2xl border-l border-[#c8c4b8] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Archival hero documentary image */}
        <div className="relative h-48 sm:h-56 w-full shrink-0 bg-[#141412] overflow-hidden border-b border-[#141412]">
          {!imgFailed ? (
            <img
              src={enrichment.imageUrl}
              alt={enrichment.imageCaption}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover opacity-85 grayscale-[18%] contrast-[1.06]"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#1f1f1d] to-[#0c0c0b] flex items-end p-6">
              <span className="font-mono-tabular text-[10px] tracking-[0.14em] text-[#ecebe4]/70">
                ARCHIVAL RECORD · {caseFile.title.toUpperCase()}
              </span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/20" />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dossier paper"
            className="absolute top-4 right-4 p-2 bg-[#ecebe4]/95 text-[#141412] hover:bg-white border border-[#141412]/30 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="absolute bottom-3 left-6 right-6 flex items-end justify-between gap-4">
            <div>
              <div className="font-mono-tabular text-[10px] tracking-[0.16em] text-[#e8ff00] font-medium">
                DOSSIER {caseFile.index} · {SECTOR_META[caseFile.sectorFocus].label.toUpperCase()}
              </div>
              <p className="font-mono-tabular text-[10px] text-[#ecebe4]/80 mt-1 line-clamp-1">
                {enrichment.imageCaption}
              </p>
            </div>
            <span className="hidden sm:inline-block font-mono-tabular text-[9.5px] px-2 py-0.5 border border-[#c8102e] bg-[#ecebe4] text-[#c8102e] font-semibold tracking-[0.12em] shrink-0">
              FILED {caseFile.updated}
            </span>
          </div>
        </div>

        {/* Title & tabs header */}
        <header className="px-6 sm:px-9 pt-6 pb-0 border-b border-[#141412]/25 shrink-0">
          <h2 className="text-[28px] sm:text-[36px] font-normal leading-[1.06] tracking-[-0.025em] text-[#141412] [text-wrap:balance]">
            {caseFile.title}
          </h2>
          <p className="text-[14px] leading-relaxed text-[#5d5b54] mt-2">{caseFile.subtitle}</p>

          <div role="tablist" aria-label="Dossier sections" className="flex items-center gap-1 sm:gap-2 mt-5 overflow-x-auto">
            {(
              [
                { id: 'overview', label: 'OVERVIEW' },
                { id: 'history', label: 'HISTORY' },
                { id: 'evidence', label: `EVIDENCE (${enrichment.evidence.length})` },
                { id: 'news', label: `NEWS (${enrichment.news.length})` },
                { id: 'risk', label: 'RISK MATRIX' },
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
                  className={`px-2.5 sm:px-3 py-2 font-mono-tabular text-[10px] tracking-[0.1em] whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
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

        {/* Tab content */}
        <div className="px-6 sm:px-9 py-6 flex flex-col gap-7 flex-1">
          {tab === 'overview' && (
            <>
              <section className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[#141412]/20 pb-5">
                <div>
                  <div className="font-mono-tabular text-[38px] sm:text-[44px] font-normal leading-none tracking-tight text-[#141412]">
                    {caseFile.headlineFigure}
                  </div>
                  <div className="font-mono-tabular text-[11px] text-[#5d5b54] mt-1.5">
                    {caseFile.headlineCaption}
                  </div>
                </div>
                <div className="font-mono-tabular text-[10px] text-[#5d5b54] text-right">
                  <div>{members.length} ENTITIES MAPPED</div>
                  <div className="text-[#c8102e] mt-0.5 font-semibold">ARCHIVE ID {caseFile.index}</div>
                </div>
              </section>

              <p className="text-[15.5px] leading-[1.68] text-[#141412]">{caseFile.lead}</p>

              {/* Key flows table */}
              <section>
                <h3 className="font-mono-tabular text-[10.5px] tracking-[0.14em] text-[#c8102e] font-medium mb-3">
                  TRACKED CAPITAL &amp; CONTRACT FLOWS
                </h3>
                <div className="border-t border-b border-[#141412]/30 divide-y divide-[#141412]/15">
                  {caseFile.keyFlows.map((flow, idx) => (
                    <div
                      key={idx}
                      className="py-3 grid grid-cols-12 gap-2 items-baseline text-[13px]"
                    >
                      <div className="col-span-5 font-medium text-[#141412]">
                        {flow.from} <span className="text-[#5d5b54]">→</span> {flow.to}
                      </div>
                      <div className="col-span-3 font-mono-tabular text-[12px] font-semibold text-[#c8102e]">
                        {flow.amount}
                      </div>
                      <div className="col-span-4 text-[12px] text-[#5d5b54]">{flow.note}</div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Sections */}
              <div className="flex flex-col gap-5">
                {caseFile.sections.map((sec, idx) => (
                  <section key={idx}>
                    <h3 className="text-[18px] font-semibold tracking-[-0.01em] text-[#141412] mb-1.5">
                      {idx + 1}. {sec.heading}
                    </h3>
                    <p className="text-[14px] leading-[1.68] text-[#2a2926]">{sec.body}</p>
                  </section>
                ))}
              </div>

              {/* Entities with logos & TradingView links */}
              <section className="pt-4 border-t border-[#141412]/25">
                <h3 className="font-mono-tabular text-[10px] tracking-[0.14em] text-[#5d5b54] mb-3">
                  LINKED ENTITIES &amp; LOGOS ({members.length})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {members.map((e) => {
                    const tv = getTradingViewInfo(e);
                    return (
                      <div
                        key={e.id}
                        className="p-2.5 border border-[#141412]/18 bg-[#f4f3ec] flex items-center justify-between gap-2.5"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectEntity(e.id);
                          }}
                          className="flex items-center gap-2.5 min-w-0 text-left group cursor-pointer flex-1"
                        >
                          <CompanyLogo entity={e} size="sm" tone="paper" />
                          <span className="min-w-0">
                            <span className="block text-[12.5px] font-medium text-[#141412] group-hover:text-[#c8102e] truncate">
                              {e.shortName ?? e.name}
                            </span>
                            <span className="block font-mono-tabular text-[9px] text-[#5d5b54] truncate">
                              {ENTITY_META[e.type].label}
                            </span>
                          </span>
                        </button>
                        {tv ? (
                          <a
                            href={tv.symbolUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={`Open ${tv.symbol} on TradingView`}
                            className="font-mono-tabular text-[9px] px-1.5 py-0.5 border border-[#141412]/25 text-[#141412] hover:bg-[#141412] hover:text-[#ecebe4] flex items-center gap-0.5 shrink-0"
                          >
                            <span>TV</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        ) : (
                          <ArrowUpRight className="w-3.5 h-3.5 text-[#5d5b54] shrink-0" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          {tab === 'history' && (
            <section className="flex flex-col gap-5">
              <div className="font-mono-tabular text-[10.5px] tracking-[0.14em] text-[#c8102e] font-medium">
                CHRONOLOGICAL TIMELINE &amp; TURNING POINTS
              </div>
              <ol className="relative border-l border-[#141412]/30 ml-2 flex flex-col gap-6 pl-6">
                {enrichment.history.map((h, i) => (
                  <li key={i} className="relative">
                    <span className="absolute -left-[29px] top-1.5 w-2.5 h-2.5 rounded-full bg-[#c8102e] border-2 border-[#ecebe4]" />
                    <div className="font-mono-tabular text-[11px] font-semibold text-[#c8102e]">
                      {h.year}
                    </div>
                    <h4 className="text-[17px] font-semibold text-[#141412] mt-0.5">{h.title}</h4>
                    <p className="text-[14px] leading-relaxed text-[#2a2926] mt-1">{h.detail}</p>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {tab === 'evidence' && (
            <section className="flex flex-col gap-4">
              <div className="font-mono-tabular text-[10.5px] tracking-[0.14em] text-[#c8102e] font-medium flex items-center gap-2">
                <FileText className="w-3.5 h-3.5" />
                EVIDENCE LOCKER &amp; FILING EXHIBITS
              </div>
              {enrichment.evidence.map((ev) => (
                <div
                  key={ev.code}
                  className="border border-[#141412]/25 bg-[#f5f4ee] p-4 flex flex-col gap-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono-tabular text-[10px] font-semibold text-[#141412]">
                      {ev.code} · {ev.type} · {ev.date}
                    </span>
                    <span
                      className={`font-mono-tabular text-[9.5px] px-2 py-0.5 flex items-center gap-1 ${
                        ev.verified
                          ? 'bg-[#d7e2d5] text-[#1e4620]'
                          : 'bg-[#e6dfd0] text-[#5b4310]'
                      }`}
                    >
                      <ShieldCheck className="w-3 h-3" />
                      {ev.verified ? 'PRIMARY FILING' : 'REPORTED'}
                    </span>
                  </div>
                  <h4 className="text-[15.5px] font-semibold text-[#141412]">{ev.title}</h4>
                  <p className="text-[13.5px] leading-relaxed text-[#2a2926]">{ev.excerpt}</p>
                </div>
              ))}
            </section>
          )}

          {tab === 'news' && (
            <section className="flex flex-col gap-4">
              <div className="font-mono-tabular text-[10.5px] tracking-[0.14em] text-[#c8102e] font-medium flex items-center gap-2">
                <Newspaper className="w-3.5 h-3.5" />
                RECENT BRIEFS &amp; MARKET DEVELOPMENTS
              </div>
              <div className="divide-y divide-[#141412]/20 border-t border-b border-[#141412]/20">
                {enrichment.news.map((item, i) => (
                  <article key={i} className="py-4 flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2 font-mono-tabular text-[10px] text-[#5d5b54]">
                      <span>
                        {item.date} · {item.outlet}
                      </span>
                      <span className="font-semibold text-[#c8102e]">{item.tag}</span>
                    </div>
                    <h4 className="text-[16px] font-semibold leading-snug text-[#141412]">
                      {item.headline}
                    </h4>
                    <p className="text-[13.5px] leading-relaxed text-[#2a2926]">{item.summary}</p>
                  </article>
                ))}
              </div>
            </section>
          )}

          {tab === 'risk' && (
            <section className="flex flex-col gap-4">
              <div className="font-mono-tabular text-[10.5px] tracking-[0.14em] text-[#c8102e] font-medium flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5" />
                STRUCTURAL RISK &amp; EXPOSURE ASSESSMENT
              </div>
              <div className="flex flex-col gap-3">
                {enrichment.risks.map((risk, i) => {
                  const st = RISK_STYLE[risk.level];
                  return (
                    <div
                      key={i}
                      className="border border-[#141412]/20 bg-[#f5f4ee] p-4 flex flex-col gap-2"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <h4 className="text-[15px] font-semibold text-[#141412]">{risk.category}</h4>
                        <span
                          className="font-mono-tabular text-[9.5px] font-semibold px-2 py-0.5 tracking-[0.08em]"
                          style={{ backgroundColor: st.bg, color: st.text }}
                        >
                          {risk.level}
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1 h-1.5">
                        {[1, 2, 3, 4].map((step) => (
                          <div
                            key={step}
                            style={{
                              backgroundColor: step <= risk.score ? st.bar : '#dcd9ce',
                            }}
                          />
                        ))}
                      </div>
                      <p className="text-[13px] leading-relaxed text-[#2a2926]">{risk.note}</p>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Sources footer */}
          <footer className="mt-auto pt-5 border-t border-[#141412] text-[11px] text-[#5d5b54]">
            <h4 className="font-mono-tabular text-[9.5px] tracking-[0.14em] text-[#141412] mb-2">
              PRIMARY REFERENCES &amp; DISCLOSURES
            </h4>
            <ul className="flex flex-col gap-1 font-mono-tabular text-[10px]">
              {caseFile.sources.map((src, i) => (
                <li key={i}>
                  [{i + 1}] {src}
                </li>
              ))}
            </ul>
          </footer>
        </div>
      </article>
    </div>
  );
};
