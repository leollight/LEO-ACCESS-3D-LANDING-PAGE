import { useState } from 'react';
import { X } from 'lucide-react';
import type { ProcessedLogoBundle } from '../three/logoProcessor';

interface CutoutInspectorProps {
  bundle: ProcessedLogoBundle;
  onClose: () => void;
}

type InspectorTab = 'full' | 'split' | 'layers' | 'mask';
type PreviewSurface =
  | 'checker-dark'
  | 'checker-light'
  | 'solid-dark'
  | 'solid-light';

export function CutoutInspector({ bundle, onClose }: CutoutInspectorProps) {
  const [tab, setTab] = useState<InspectorTab>('full');
  const [surface, setSurface] = useState<PreviewSurface>('checker-dark');

  const surfaceBgClass =
    surface === 'checker-dark'
      ? 'checker-bg-dark'
      : surface === 'checker-light'
        ? 'checker-bg-light'
        : surface === 'solid-dark'
          ? 'bg-[#070b14]'
          : 'bg-white';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cutout-inspector-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-2xl bg-[#0c1322] border border-slate-700/80 text-slate-100 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-800">
          <div>
            <h2
              id="cutout-inspector-title"
              className="font-display text-lg font-semibold tracking-tight text-white"
            >
              Cutout & 3D Layer Inspection
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 flex flex-wrap items-center gap-x-2">
              <span className="font-mono-tabular">
                {bundle.sourceWidth} × {bundle.sourceHeight}px source
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {bundle.totalHolesRemoved} enclosed letter & emblem pockets cleared
              </span>
              <span aria-hidden="true">·</span>
              <span>Emblem & wordmark cleanly separated</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cutout inspector"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Toolbar: Tabs + Preview Backdrop Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 bg-[#090f1c] border-b border-slate-800">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-900/90">
            {(
              [
                { id: 'full', label: 'Full Lockup Cut' },
                { id: 'split', label: 'Emblem & Wordmark Split' },
                { id: 'layers', label: '3D Relief Layers' },
                { id: 'mask', label: 'Silhouette Masks' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  tab === item.id
                    ? 'bg-sky-500/20 text-sky-200 ring-1 ring-inset ring-sky-400/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {tab !== 'mask' && (
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>Backdrop</span>
              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-900">
                {(
                  [
                    { id: 'checker-dark', label: 'Dark Grid' },
                    { id: 'checker-light', label: 'Light Grid' },
                    { id: 'solid-dark', label: 'Black' },
                    { id: 'solid-light', label: 'White' },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSurface(s.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      surface === s.id
                        ? 'bg-slate-700 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Content Viewport */}
        <div className="p-6 overflow-y-auto flex-1">
          {tab === 'full' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              <div className="flex flex-col">
                <div className="flex items-baseline justify-between mb-2">
                  <span className="text-sm font-medium text-slate-200">
                    Original Source
                  </span>
                  <span className="text-xs text-slate-400">
                    Baked RGB checkerboard (no alpha)
                  </span>
                </div>
                <div className="flex-1 min-h-[280px] rounded-xl border border-slate-800 bg-[#121928] p-4 flex items-center justify-center overflow-hidden">
                  <img
                    src={bundle.originalUrl}
                    alt="Original Leo Access logo with baked checkerboard background"
                    referrerPolicy="no-referrer"
                    className="max-h-[340px] w-auto object-contain rounded-md"
                  />
                </div>
              </div>

              <div className="flex flex-col">
                <div className="flex items-baseline justify-between mb-2">
                  <span className="text-sm font-medium text-white">
                    Separated Full Lockup Cutout
                  </span>
                  <span className="text-xs text-sky-400 font-mono-tabular">
                    {bundle.fullWidth} × {bundle.fullHeight}px
                  </span>
                </div>
                <div
                  className={`flex-1 min-h-[280px] rounded-xl border border-slate-700/80 p-5 flex items-center justify-center overflow-hidden ${surfaceBgClass}`}
                >
                  <img
                    src={bundle.fullPreviewUrl}
                    alt="Clean separated Leo Access full logo cutout"
                    referrerPolicy="no-referrer"
                    className="max-h-[340px] w-auto object-contain drop-shadow-[0_12px_24px_rgba(0,0,0,0.4)]"
                  />
                </div>
              </div>
            </div>
          )}

          {tab === 'split' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              <div className="flex flex-col">
                <div className="flex items-baseline justify-between mb-2">
                  <span className="text-sm font-medium text-white">
                    01. Isolated Emblem
                  </span>
                  <span className="text-xs text-sky-400 font-mono-tabular">
                    {bundle.emblem.width} × {bundle.emblem.height}px
                  </span>
                </div>
                <div
                  className={`flex-1 min-h-[280px] rounded-xl border border-slate-700/80 p-5 flex items-center justify-center overflow-hidden ${surfaceBgClass}`}
                >
                  <img
                    src={bundle.emblem.previewUrl}
                    alt="Clean isolated Leo Access lion shield emblem"
                    referrerPolicy="no-referrer"
                    className="max-h-[310px] w-auto object-contain"
                  />
                </div>
              </div>

              <div className="flex flex-col">
                <div className="flex items-baseline justify-between mb-2">
                  <span className="text-sm font-medium text-white">
                    02. Isolated Wordmark (All Counters Cut)
                  </span>
                  <span className="text-xs text-sky-400 font-mono-tabular">
                    {bundle.wordmark.width} × {bundle.wordmark.height}px
                  </span>
                </div>
                <div
                  className={`flex-1 min-h-[280px] rounded-xl border border-slate-700/80 p-5 flex items-center justify-center overflow-hidden ${surfaceBgClass}`}
                >
                  <img
                    src={bundle.wordmark.previewUrl}
                    alt="Clean isolated Leo Access wordmark and tagline cutout"
                    referrerPolicy="no-referrer"
                    className="max-h-[310px] w-full object-contain"
                  />
                </div>
              </div>
            </div>
          )}

          {tab === 'layers' && (
            <div className="space-y-4">
              <p className="text-sm text-slate-300 leading-relaxed max-w-3xl">
                The emblem is sculpted into three extruded 3D depth planes above
                the independently extruded high-resolution wordmark.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-white mb-1">
                    01. Core Shield Body
                  </span>
                  <span className="text-xs text-slate-400 mb-3">
                    Full beveled extrusion with color-matched glossy sidewalls
                  </span>
                  <div
                    className={`h-56 rounded-xl border border-slate-800 p-4 flex items-center justify-center ${surfaceBgClass}`}
                  >
                    <img
                      src={bundle.emblem.previewUrl}
                      alt="Core shield body layer"
                      referrerPolicy="no-referrer"
                      className="max-h-full w-auto object-contain"
                    />
                  </div>
                </div>

                <div className="flex flex-col">
                  <span className="text-sm font-medium text-white mb-1">
                    02. Sweeping Emerald Arrow
                  </span>
                  <span className="text-xs text-slate-400 mb-3">
                    Lifted forward along a 3D orbital curve across the shield
                  </span>
                  <div
                    className={`h-56 rounded-xl border border-slate-800 p-4 flex items-center justify-center ${surfaceBgClass}`}
                  >
                    <img
                      src={bundle.arrowLayerPreviewUrl}
                      alt="Extracted emerald sweeping arrow layer"
                      referrerPolicy="no-referrer"
                      className="max-h-full w-auto object-contain"
                    />
                  </div>
                </div>

                <div className="flex flex-col">
                  <span className="text-sm font-medium text-white mb-1">
                    03. Sculpted Lion Relief
                  </span>
                  <span className="text-xs text-slate-400 mb-3">
                    Raised porcelain-enamel head with glossy clearcoat finish
                  </span>
                  <div
                    className={`h-56 rounded-xl border border-slate-800 p-4 flex items-center justify-center ${surfaceBgClass}`}
                  >
                    <img
                      src={bundle.lionLayerPreviewUrl}
                      alt="Extracted sculpted lion head relief layer"
                      referrerPolicy="no-referrer"
                      className="max-h-full w-auto object-contain"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'mask' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex flex-col">
                <span className="text-sm font-medium text-white mb-2">
                  Emblem Extrusion Silhouette
                </span>
                <div className="rounded-xl border border-slate-800 bg-[#080d18] p-4 flex items-center justify-center min-h-[260px]">
                  <img
                    src={bundle.emblem.maskUrl}
                    alt="Emblem alpha silhouette mask"
                    referrerPolicy="no-referrer"
                    className="max-h-[300px] w-auto object-contain"
                  />
                </div>
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-medium text-white mb-2">
                  Wordmark Extrusion Silhouette (O, A & Counters Open)
                </span>
                <div className="rounded-xl border border-slate-800 bg-[#080d18] p-4 flex items-center justify-center min-h-[260px]">
                  <img
                    src={bundle.wordmark.maskUrl}
                    alt="Wordmark alpha silhouette mask"
                    referrerPolicy="no-referrer"
                    className="max-h-[300px] w-full object-contain"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
