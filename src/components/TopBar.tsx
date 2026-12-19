import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, Volume2, VolumeX, X } from 'lucide-react';
import { ENTITY_META, Entity, ViewMode } from '../types/ecosystem';
import { searchEntities } from '../utils/graphAnalytics';

interface TopBarProps {
  view: ViewMode;
  onChangeView: (view: ViewMode) => void;
  entities: Entity[];
  onSelectEntity: (entityId: string) => void;
  onResetHome: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

const NAV_ITEMS: Array<{ id: ViewMode; label: string }> = [
  { id: 'map', label: 'MAP' },
  { id: 'index', label: 'INDEX' },
  { id: 'sectors', label: 'SECTORS' },
  { id: 'about', label: 'ABOUT' },
];

export const TopBar: React.FC<TopBarProps> = ({
  view,
  onChangeView,
  entities,
  onSelectEntity,
  onResetHome,
  soundEnabled,
  onToggleSound,
}) => {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const boxRef = useRef<HTMLDivElement | null>(null);

  const results = useMemo(() => searchEntities(entities, query, 8), [entities, query]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      } else if (e.key === 'Escape') {
        setOpen(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const pickEntity = (id: string) => {
    onSelectEntity(id);
    setQuery('');
    setOpen(false);
    inputRef.current?.blur();
  };

  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  return (
    <header className="fixed top-0 left-0 right-0 z-40 h-14 sm:h-16 px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4 bg-gradient-to-b from-[#080808] via-[#080808]/95 to-transparent pointer-events-none">
      {/* Brand zone */}
      <button
        type="button"
        onClick={onResetHome}
        className="pointer-events-auto text-left flex flex-col leading-none group whitespace-nowrap shrink-0 cursor-pointer"
        aria-label="KAPITAL.ID Home Overview"
      >
        <span className="font-mono-tabular text-[13px] sm:text-[16px] font-semibold tracking-[0.12em] sm:tracking-[0.14em] text-[#f1f1ed] group-hover:text-[#e8ff00] transition-colors">
          KAPITAL.ID
        </span>
        <span className="hidden sm:block font-mono-tabular text-[10px] tracking-[0.06em] text-[#949494] mt-1">
          Database / 2026 · Indonesia ecosystem
        </span>
      </button>

      {/* Desktop search bar */}
      <div ref={boxRef} className="pointer-events-auto relative hidden sm:block flex-1 max-w-xs md:max-w-sm">
        <div className="flex items-center border border-[#343434] bg-[#0e0e0d]/90 focus-within:border-[#e8ff00] transition-colors h-8 px-2.5 gap-2">
          <span className="font-mono-tabular text-[11px] text-[#5c5c5a] select-none">/</span>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && results.length > 0) {
                pickEntity(results[0].id);
              }
            }}
            placeholder="Search companies, tickers, sectors..."
            aria-label="Search the database"
            className="w-full bg-transparent text-[12px] font-mono-tabular text-[#f1f1ed] placeholder:text-[#5c5c5a] outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="text-[#949494] hover:text-[#f1f1ed] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {open && query.trim().length > 0 && (
          <div
            role="listbox"
            aria-label="Search results"
            className="absolute top-full left-0 right-0 mt-1 border border-[#343434] bg-[#0e0e0d] max-h-80 overflow-y-auto scroll-quiet z-50"
          >
            {results.length === 0 ? (
              <div className="px-3 py-4 text-[11px] font-mono-tabular text-[#949494]">
                No entities matching “{query}”.
              </div>
            ) : (
              results.map((entity) => {
                const meta = ENTITY_META[entity.type];
                return (
                  <button
                    key={entity.id}
                    type="button"
                    role="option"
                    onClick={() => pickEntity(entity.id)}
                    className="w-full px-3 py-2.5 flex items-center justify-between gap-3 text-left border-b border-[#1f1f1e] last:border-b-0 hover:bg-[#1a1a18] transition-colors cursor-pointer"
                  >
                    <div className="min-w-0 flex items-center gap-2.5">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: meta.color }}
                      />
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-medium text-[#f1f1ed] truncate">
                          {entity.name}
                        </div>
                        <div className="font-mono-tabular text-[10px] text-[#949494] truncate">
                          {meta.label} · {entity.country}
                          {entity.ticker ? ` · ${entity.ticker}` : ''}
                        </div>
                      </div>
                    </div>
                    <span className="font-mono-tabular text-[10px] text-[#e8ff00] shrink-0">
                      {entity.valueLabel.split(' ')[0]}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* View navigation */}
      <nav aria-label="Views" className="pointer-events-auto flex items-center gap-2.5 sm:gap-5 shrink-0">
        {NAV_ITEMS.map((item) => {
          const active = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => onChangeView(item.id)}
              className={`font-mono-tabular text-[9.5px] sm:text-[11px] tracking-[0.08em] sm:tracking-[0.11em] whitespace-nowrap shrink-0 cursor-pointer transition-colors py-1 ${
                active
                  ? 'text-[#f1f1ed] border-b border-[#e8ff00]'
                  : 'text-[#949494] hover:text-[#f1f1ed] border-b border-transparent'
              }`}
            >
              {active && (
                <span className="hidden sm:inline-block w-1.5 h-1.5 rounded-full bg-[#e8ff00] mr-1.5 align-middle" />
              )}
              {item.label}
            </button>
          );
        })}
        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
          aria-pressed={soundEnabled}
          title={soundEnabled ? 'Sound FX: ON' : 'Sound FX: OFF'}
          className={`p-1 sm:px-2 sm:py-1 sm:border font-mono-tabular text-[10px] tracking-[0.08em] flex items-center gap-1.5 cursor-pointer transition-colors ${
            soundEnabled
              ? 'sm:border-[#343434] text-[#e8ff00] sm:hover:border-[#e8ff00]'
              : 'sm:border-[#242422] text-[#7c7c78] hover:text-[#f1f1ed]'
          }`}
        >
          {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          <span className="hidden md:inline">{soundEnabled ? 'SFX' : 'MUTE'}</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileSearchOpen((prev) => !prev)}
          aria-label="Toggle search"
          className="sm:hidden p-1 text-[#949494] hover:text-[#e8ff00] cursor-pointer"
        >
          {mobileSearchOpen ? <X className="w-3.5 h-3.5" /> : <Search className="w-3.5 h-3.5" />}
        </button>
      </nav>

      {/* Mobile slide-down search bar */}
      {mobileSearchOpen && (
        <div className="pointer-events-auto sm:hidden fixed top-14 left-3 right-3 z-50 border border-[#343434] bg-[#0e0e0d]">
          <div className="flex items-center px-3 h-10 gap-2 border-b border-[#1f1f1e]">
            <Search className="w-3.5 h-3.5 text-[#5c5c5a]" />
            <input
              type="search"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search companies, tickers..."
              aria-label="Search database mobile"
              className="w-full bg-transparent text-[12px] font-mono-tabular text-[#f1f1ed] placeholder:text-[#5c5c5a] outline-none"
            />
          </div>
          {query.trim().length > 0 && (
            <div className="max-h-60 overflow-y-auto scroll-quiet">
              {results.length === 0 ? (
                <div className="px-3 py-3 text-[11px] font-mono-tabular text-[#949494]">
                  No entities matching “{query}”.
                </div>
              ) : (
                results.map((entity) => (
                  <button
                    key={entity.id}
                    type="button"
                    onClick={() => {
                      pickEntity(entity.id);
                      setMobileSearchOpen(false);
                    }}
                    className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left border-b border-[#1f1f1e] last:border-b-0 hover:bg-[#1a1a18] cursor-pointer"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: ENTITY_META[entity.type].color }}
                      />
                      <span className="text-[12px] text-[#f1f1ed] truncate">{entity.name}</span>
                    </span>
                    <span className="font-mono-tabular text-[10px] text-[#e8ff00] shrink-0">
                      {entity.valueLabel.split(' ')[0]}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </header>
  );
};
