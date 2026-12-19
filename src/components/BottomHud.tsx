import React from 'react';
import { Maximize2, Minus, Plus, RotateCcw } from 'lucide-react';
import { LabelMode, LayoutMode } from '../types/ecosystem';
import { CameraState } from './NetworkCanvas';

interface BottomHudProps {
  layoutMode: LayoutMode;
  onChangeLayout: (mode: LayoutMode) => void;
  labelMode: LabelMode;
  onChangeLabelMode: (mode: LabelMode) => void;
  camera: CameraState;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
  onToggleFullscreen: () => void;
}

const LAYOUT_OPTIONS: Array<{ id: LayoutMode; label: string }> = [
  { id: 'network', label: 'NETWORK' },
  { id: 'orbit', label: 'ORBIT' },
  { id: 'clusters', label: 'CLUSTERS' },
  { id: 'flow', label: 'FLOW' },
  { id: 'holdings', label: 'HOLDINGS' },
];

export const BottomHud: React.FC<BottomHudProps> = ({
  layoutMode,
  onChangeLayout,
  labelMode,
  onChangeLabelMode,
  camera,
  onZoomIn,
  onZoomOut,
  onReset,
  onToggleFullscreen,
}) => {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-30 px-3 md:px-4 pb-3 pt-4 bg-gradient-to-t from-[#080808] via-[#080808]/88 to-transparent pointer-events-none flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2 md:gap-4">
        {/* Left: Zoom readout + Names toggle */}
        <div className="pointer-events-auto flex items-center gap-3">
          <span className="hidden lg:inline font-mono-tabular text-[10px] tracking-[0.08em] text-[#7c7c78]">
            ZOOM 01 — SYSTEM · ×{camera.zoom.toFixed(2)}
          </span>
          <div
            role="group"
            aria-label="Names on map"
            className="flex items-center border border-[#2c2c2a] bg-[#0e0e0d]/95"
          >
            <span className="px-2 py-1 font-mono-tabular text-[9.5px] tracking-[0.1em] text-[#7c7c78] border-r border-[#2c2c2a]">
              NAMES
            </span>
            {(['off', 'key', 'all'] as const).map((m) => {
              const active = labelMode === m;
              return (
                <button
                  key={m}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChangeLabelMode(m)}
                  className={`px-2 py-1 font-mono-tabular text-[9.5px] tracking-[0.08em] cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#e8ff00] text-[#080808] font-semibold'
                      : 'text-[#949494] hover:text-[#f1f1ed]'
                  }`}
                >
                  {m.toUpperCase()}
                </button>
              );
            })}
          </div>
        </div>

        {/* Center: Layout switcher */}
        <div
          role="group"
          aria-label="Layout"
          className="pointer-events-auto flex items-center border border-[#2c2c2a] bg-[#0e0e0d]/95 max-w-full"
        >
          {LAYOUT_OPTIONS.map((opt) => {
            const active = layoutMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeLayout(opt.id)}
                className={`px-2 sm:px-3 py-1.5 font-mono-tabular text-[8.5px] sm:text-[10px] tracking-[0.06em] sm:tracking-[0.1em] whitespace-nowrap shrink-0 cursor-pointer transition-colors flex items-center gap-1 sm:gap-1.5 ${
                  active
                    ? 'text-[#f1f1ed] bg-[#1d1d1b]'
                    : 'text-[#7c7c78] hover:text-[#f1f1ed]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`inline-block w-1.5 h-1.5 rounded-full ${
                    active ? 'bg-[#e8ff00]' : 'border border-[#5c5c5a]'
                  }`}
                />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>

        {/* Right: Map controls + coordinates */}
        <div className="pointer-events-auto flex items-center gap-2">
          <span className="hidden xl:inline font-mono-tabular text-[9.5px] tracking-[0.06em] text-[#5c5c5a]">
            X {camera.x.toFixed(0)} · Y {camera.y.toFixed(0)} · {layoutMode.toUpperCase()}
          </span>
          <div
            aria-label="Map controls"
            className="flex items-center border border-[#2c2c2a] bg-[#0e0e0d]/95 divide-x divide-[#2c2c2a]"
          >
            <button
              type="button"
              onClick={onZoomIn}
              aria-label="Zoom in"
              className="p-1.5 text-[#c9c9c3] hover:text-[#e8ff00] hover:bg-[#1a1a18] cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onZoomOut}
              aria-label="Zoom out"
              className="p-1.5 text-[#c9c9c3] hover:text-[#e8ff00] hover:bg-[#1a1a18] cursor-pointer transition-colors"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onReset}
              aria-label="Reset view"
              className="p-1.5 text-[#c9c9c3] hover:text-[#e8ff00] hover:bg-[#1a1a18] cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onToggleFullscreen}
              aria-label="Full screen"
              className="hidden sm:block p-1.5 text-[#c9c9c3] hover:text-[#e8ff00] hover:bg-[#1a1a18] cursor-pointer transition-colors"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
