import React, { useEffect } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import { CaseFile, ENTITY_META, Entity, SECTOR_META } from '../types/ecosystem';

interface CaseFilePaperProps {
  caseFile: CaseFile;
  entities: Entity[];
  onClose: () => void;
  onSelectEntity: (entityId: string) => void;
}

export const CaseFilePaper: React.FC<CaseFilePaperProps> = ({
  caseFile,
  entities,
  onClose,
  onSelectEntity,
}) => {
  const members = React.useMemo(
    () =>
      caseFile.entityIds
        .map((id) => entities.find((e) => e.id === id))
        .filter((e): e is Entity => Boolean(e)),
    [caseFile, entities],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Case File ${caseFile.index}: ${caseFile.title}`}
      className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <article
        className="paper-sheet relative w-full max-w-2xl h-full overflow-y-auto scroll-paper shadow-2xl border-l border-[#c8c4b8] px-6 sm:px-10 py-8 sm:py-10 flex flex-col gap-7"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top dossier stamp */}
        <header className="flex items-start justify-between gap-4 border-b border-[#141412] pb-5">
          <div>
            <div className="font-mono-tabular text-[10.5px] tracking-[0.14em] text-[#c8102e] font-medium">
              DOSSIER {caseFile.index} · {SECTOR_META[caseFile.sectorFocus].label.toUpperCase()}
            </div>
            <h2 className="text-[32px] sm:text-[40px] font-normal leading-[1.06] tracking-[-0.025em] text-[#141412] mt-2 [text-wrap:balance]">
              {caseFile.title}
            </h2>
            <p className="text-[15px] leading-relaxed text-[#5d5b54] mt-3 max-w-xl">
              {caseFile.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dossier paper"
            className="p-2 border border-[#141412]/30 text-[#141412] hover:bg-[#141412] hover:text-[#ecebe4] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Headline figure strip */}
        <section className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[#141412]/20 pb-5">
          <div>
            <div className="font-mono-tabular text-[40px] sm:text-[48px] font-normal leading-none tracking-tight text-[#141412]">
              {caseFile.headlineFigure}
            </div>
            <div className="font-mono-tabular text-[11px] text-[#5d5b54] mt-1.5">
              {caseFile.headlineCaption}
            </div>
          </div>
          <div className="font-mono-tabular text-[10.5px] text-[#5d5b54] text-right">
            <div>KAPITAL.ID ARCHIVE</div>
            <div className="text-[#141412] mt-0.5">UPDATED {caseFile.updated}</div>
          </div>
        </section>

        {/* Editorial lead */}
        <p className="text-[16px] leading-[1.68] text-[#141412]">{caseFile.lead}</p>

        {/* Key financial flows ledger */}
        <section>
          <h3 className="font-mono-tabular text-[10.5px] tracking-[0.14em] text-[#c8102e] font-medium mb-3">
            TRACKED CAPITAL & CONTRACT FLOWS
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

        {/* Investigative sections */}
        <div className="flex flex-col gap-6">
          {caseFile.sections.map((sec, idx) => (
            <section key={idx}>
              <h3 className="text-[19px] font-semibold tracking-[-0.01em] text-[#141412] mb-2">
                {idx + 1}. {sec.heading}
              </h3>
              <p className="text-[14.5px] leading-[1.68] text-[#2a2926]">{sec.body}</p>
            </section>
          ))}
        </div>

        {/* Linked entities directory */}
        <section className="pt-4 border-t border-[#141412]/25">
          <h3 className="font-mono-tabular text-[10.5px] tracking-[0.14em] text-[#5d5b54] mb-3">
            ENTITIES IN THIS DOSSIER ({members.length}) — CLICK TO LOCATE ON MAP
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 divide-y sm:divide-y-0 divide-[#141412]/12">
            {members.map((e) => (
              <button
                key={e.id}
                type="button"
                onClick={() => {
                  onClose();
                  onSelectEntity(e.id);
                }}
                className="py-2 border-b border-[#141412]/15 flex items-center justify-between gap-2 text-left group cursor-pointer"
              >
                <span className="min-w-0">
                  <span className="block text-[13px] font-medium text-[#141412] group-hover:text-[#c8102e] truncate transition-colors">
                    {e.name}
                  </span>
                  <span className="block font-mono-tabular text-[9.5px] text-[#5d5b54]">
                    {ENTITY_META[e.type].label} · {e.country}
                  </span>
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#5d5b54] group-hover:text-[#c8102e] shrink-0" />
              </button>
            ))}
          </div>
        </section>

        {/* Sources */}
        <footer className="pt-4 border-t border-[#141412] text-[12px] text-[#5d5b54]">
          <h4 className="font-mono-tabular text-[10px] tracking-[0.14em] text-[#141412] mb-2">
            PRIMARY REFERENCES & DISCLOSURES
          </h4>
          <ul className="flex flex-col gap-1 font-mono-tabular text-[10.5px]">
            {caseFile.sources.map((src, i) => (
              <li key={i}>
                [{i + 1}] {src}
              </li>
            ))}
          </ul>
        </footer>
      </article>
    </div>
  );
};
