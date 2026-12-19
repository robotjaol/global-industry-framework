import React from 'react';
import { ArrowUpRight, Trash2 } from 'lucide-react';
import {
  ENTITY_META,
  Entity,
  EntityType,
  RELATION_META,
  RelationType,
} from '../types/ecosystem';

interface AboutViewProps {
  entities: Entity[];
  bookmarkedIds: string[];
  onJumpToEntity: (entityId: string) => void;
  onRemoveBookmark: (entityId: string) => void;
}

export const AboutView: React.FC<AboutViewProps> = ({
  entities,
  bookmarkedIds,
  onJumpToEntity,
  onRemoveBookmark,
}) => {
  const bookmarks = bookmarkedIds
    .map((id) => entities.find((e) => e.id === id))
    .filter((e): e is Entity => Boolean(e));

  return (
    <main className="fixed inset-0 pt-20 pb-12 px-4 md:px-8 overflow-y-auto scroll-quiet bg-[#080808]">
      <div className="max-w-4xl mx-auto flex flex-col gap-10">
        <header className="border-b border-[#1f1f1e] pb-6">
          <div className="font-mono-tabular text-[10px] tracking-[0.14em] text-[#7c7c78] mb-2">
            ABOUT / METHODOLOGY
          </div>
          <h1 className="text-[34px] md:text-[44px] font-normal leading-[1.06] tracking-[-0.02em] text-[#f1f1ed]">
            How Capital Moves Through Indonesia
          </h1>
          <p className="text-[15px] leading-relaxed text-[#b6b6b0] mt-4 max-w-2xl">
            KAPITAL.ID is an interactive cartographic index charting how state-owned enterprises
            (BUMN), domestic family conglomerates, national banks, and foreign multinationals
            interlock across ownership stakes, supply chains, EPC contracts, and capital flows.
          </p>
        </header>

        {/* Saved bookmarks */}
        <section className="border border-[#1f1f1e] bg-[#0e0e0d] p-6">
          <h2 className="font-mono-tabular text-[10.5px] tracking-[0.14em] text-[#e8ff00] mb-3">
            SAVED BOOKMARKS ({bookmarks.length})
          </h2>
          {bookmarks.length === 0 ? (
            <p className="text-[13px] text-[#7c7c78]">
              Select any entity on the map and press <strong className="text-[#f1f1ed]">SAVE</strong> to pin it here for quick return.
            </p>
          ) : (
            <div className="divide-y divide-[#1f1f1e]">
              {bookmarks.map((e) => (
                <div key={e.id} className="py-2.5 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onJumpToEntity(e.id)}
                    className="flex items-center gap-2.5 text-left group cursor-pointer"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: ENTITY_META[e.type].color }}
                    />
                    <span className="text-[13.5px] text-[#f1f1ed] group-hover:text-[#e8ff00] transition-colors">
                      {e.name}
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#5c5c5a] group-hover:text-[#e8ff00]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveBookmark(e.id)}
                    aria-label={`Remove bookmark for ${e.name}`}
                    className="text-[#5c5c5a] hover:text-[#e5322d] p-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Legend grids */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <h2 className="font-mono-tabular text-[10.5px] tracking-[0.14em] text-[#7c7c78] mb-3 border-b border-[#1f1f1e] pb-2">
              ENTITY COLOR KEY
            </h2>
            <ul className="flex flex-col gap-3">
              {(Object.keys(ENTITY_META) as EntityType[]).map((t) => {
                const m = ENTITY_META[t];
                return (
                  <li key={t} className="flex items-start gap-3">
                    <span
                      className={`mt-1 w-3 h-3 shrink-0 ${t === 'project' ? 'rotate-45' : 'rounded-full'}`}
                      style={{ backgroundColor: m.color }}
                    />
                    <div>
                      <div className="text-[13px] font-medium text-[#f1f1ed]">{m.label}</div>
                      <div className="text-[11.5px] text-[#7c7c78]">{m.shortDesc}</div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <div>
            <h2 className="font-mono-tabular text-[10.5px] tracking-[0.14em] text-[#7c7c78] mb-3 border-b border-[#1f1f1e] pb-2">
              RELATIONSHIP & LINE KEY
            </h2>
            <ul className="flex flex-col gap-3">
              {(Object.keys(RELATION_META) as RelationType[]).map((t) => {
                const m = RELATION_META[t];
                return (
                  <li key={t} className="flex items-center gap-3">
                    <span className="w-7 h-[2px] shrink-0" style={{ backgroundColor: m.color }} />
                    <span className="text-[13px] text-[#f1f1ed]">{m.label}</span>
                  </li>
                );
              })}
            </ul>

            <div className="mt-6 pt-4 border-t border-[#1f1f1e] flex flex-col gap-2.5 text-[12px] text-[#949494]">
              <div className="flex items-center gap-3">
                <span className="w-8 border-t border-[#f1f1ed]" />
                <span>Solid line — verified primary disclosure (IDX, annual report, regulatory filing)</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="w-8 border-t border-dashed border-[#f1f1ed]" />
                <span>Dashed line — reported partnership, supply estimate, or market synthesis</span>
              </div>
            </div>
          </div>
        </section>

        {/* Shortcuts */}
        <section className="pt-4 border-t border-[#1f1f1e]">
          <h2 className="font-mono-tabular text-[10.5px] tracking-[0.14em] text-[#7c7c78] mb-3">
            KEYBOARD SHORTCUTS
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono-tabular text-[11px]">
            {[
              { key: '/', desc: 'Search database' },
              { key: '1–5', desc: 'Switch layout mode' },
              { key: 'R', desc: 'Reset map camera' },
              { key: 'ESC', desc: 'Clear selection / close' },
            ].map((s) => (
              <div key={s.key} className="border border-[#1f1f1e] bg-[#0e0e0d] p-3">
                <div className="text-[#e8ff00] font-semibold">{s.key}</div>
                <div className="text-[#949494] mt-1">{s.desc}</div>
              </div>
            ))}
          </div>
        </section>

        <footer className="pt-5 border-t border-[#1f1f1e] text-[12px] leading-relaxed text-[#7c7c78]">
          Figures represent curated order-of-magnitude reference snapshots drawn from public IDX
          disclosures, SEC/SGX/HKEX cross-filings, sovereign wealth fund annual reports, and major
          energy/mining announcements as of 2025–2026. Headline tracked totals count major anchors
          once to avoid double-counting equity stakes alongside subsidiary revenues.
        </footer>
      </div>
    </main>
  );
};
