import {
  ChevronDown,
  ChevronUp,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Waves,
} from 'lucide-react';
import type { BackFinishMode } from '../three/emblemBuilder';
import type {
  BackdropTheme,
  CutoutMode,
  MotionMode,
  StudioSceneConfig,
} from '../three/StudioScene';

interface ControlDockProps {
  config: StudioSceneConfig;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onChange: (patch: Partial<StudioSceneConfig>) => void;
  onResetCamera: () => void;
}

export function ControlDock({
  config,
  collapsed,
  onToggleCollapsed,
  onChange,
  onResetCamera,
}: ControlDockProps) {
  const isLight = config.backdrop === 'light';

  const surfaceClass = isLight
    ? 'bg-[#f8fafc]/95 border-slate-300/90 text-slate-800 shadow-[0_12px_36px_rgba(15,23,42,0.14)]'
    : 'bg-[#0b1120]/94 border-slate-700/70 text-slate-100 shadow-[0_14px_40px_rgba(0,0,0,0.55)]';

  const segBg = isLight ? 'bg-slate-200/80' : 'bg-slate-900/90';
  const segActive = isLight
    ? 'bg-white text-slate-950 shadow-xs'
    : 'bg-sky-500/20 text-sky-200 ring-1 ring-inset ring-sky-400/40';
  const segIdle = isLight
    ? 'text-slate-600 hover:text-slate-900'
    : 'text-slate-400 hover:text-slate-200';
  const labelClass = isLight ? 'text-slate-500' : 'text-slate-400';
  const dividerClass = isLight ? 'bg-slate-300/80' : 'bg-slate-700/70';

  const setCutout = (cutoutMode: CutoutMode) => onChange({ cutoutMode });
  const setMotion = (motionMode: MotionMode) => onChange({ motionMode });
  const setBack = (backFinish: BackFinishMode) => onChange({ backFinish });
  const setBackdrop = (backdrop: BackdropTheme) => onChange({ backdrop });

  return (
    <div
      className="fixed bottom-5 left-1/2 z-20 -translate-x-1/2 flex flex-col items-center pointer-events-none transition-transform duration-300 ease-out"
      style={{
        maxWidth: 'min(960px, 95vw)',
        transform: collapsed
          ? 'translate(-50%, calc(100% - 26px))'
          : 'translate(-50%, 0)',
      }}
    >
      {/* Attached Collapse / Expand Tab */}
      <button
        type="button"
        onClick={onToggleCollapsed}
        className={`pointer-events-auto inline-flex items-center gap-1.5 px-3.5 py-1 text-xs font-medium rounded-t-lg border border-b-0 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400 ${surfaceClass}`}
        aria-label={collapsed ? 'Show controls' : 'Hide controls'}
      >
        {collapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5" />
            <span>Show Controls</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5" />
            <span>Hide Controls</span>
          </>
        )}
      </button>

      {/* Main Horizontal Control Dock */}
      <div
        className={`pointer-events-auto w-full rounded-xl border px-4 py-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2.5 ${surfaceClass}`}
      >
        {/* Cutout Mode */}
        <div className="flex items-center gap-2 shrink-0">
          <span className={`text-xs font-medium ${labelClass}`}>Cut</span>
          <div className={`flex items-center p-0.5 rounded-lg ${segBg}`}>
            <button
              type="button"
              onClick={() => setCutout('full')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                config.cutoutMode === 'full' ? segActive : segIdle
              }`}
            >
              Full Lockup
            </button>
            <button
              type="button"
              onClick={() => setCutout('emblem')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                config.cutoutMode === 'emblem' ? segActive : segIdle
              }`}
            >
              Emblem Only
            </button>
          </div>
        </div>

        <div className={`hidden sm:block w-px h-5 ${dividerClass}`} />

        {/* Rotation Mode */}
        <div className="flex items-center gap-2 shrink-0">
          <div className={`flex items-center p-0.5 rounded-lg ${segBg}`}>
            <button
              type="button"
              onClick={() => setMotion('spin')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                config.motionMode === 'spin' ? segActive : segIdle
              }`}
            >
              <Play className="w-3 h-3" />
              <span>360° Spin</span>
            </button>
            <button
              type="button"
              onClick={() => setMotion('sway')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                config.motionMode === 'sway' ? segActive : segIdle
              }`}
            >
              <Waves className="w-3 h-3" />
              <span>Hero Sway</span>
            </button>
            <button
              type="button"
              onClick={() => setMotion('paused')}
              className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                config.motionMode === 'paused' ? segActive : segIdle
              }`}
              title="Pause rotation"
            >
              <Pause className="w-3 h-3" />
              <span>Pause</span>
            </button>
          </div>
        </div>

        {/* Speed Slider */}
        <div className="flex items-center gap-2 shrink-0">
          <label
            htmlFor="spin-speed-slider"
            className={`text-xs font-medium ${labelClass}`}
          >
            Speed
          </label>
          <input
            id="spin-speed-slider"
            type="range"
            min={0.2}
            max={2.4}
            step={0.05}
            value={config.spinSpeed}
            onChange={(e) => onChange({ spinSpeed: parseFloat(e.target.value) })}
            className={`studio-slider w-20 ${
              isLight ? 'bg-slate-300' : 'bg-slate-700'
            }`}
          />
          <span className="font-mono-tabular text-xs w-8 text-right opacity-80">
            {config.spinSpeed.toFixed(1)}×
          </span>
        </div>

        <div className={`hidden md:block w-px h-5 ${dividerClass}`} />

        {/* Extrusion Depth */}
        <div className="flex items-center gap-2 shrink-0">
          <label
            htmlFor="depth-slider"
            className={`text-xs font-medium ${labelClass}`}
          >
            Depth
          </label>
          <input
            id="depth-slider"
            type="range"
            min={0.55}
            max={2.2}
            step={0.05}
            value={config.depthScale}
            onChange={(e) =>
              onChange({ depthScale: parseFloat(e.target.value) })
            }
            className={`studio-slider w-20 ${
              isLight ? 'bg-slate-300' : 'bg-slate-700'
            }`}
          />
          <span className="font-mono-tabular text-xs w-8 text-right opacity-80">
            {config.depthScale.toFixed(1)}×
          </span>
        </div>

        {/* Explode 3D Layers */}
        <button
          type="button"
          onClick={() => onChange({ explodeLayers: !config.explodeLayers })}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            config.explodeLayers
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
              : isLight
                ? 'border-slate-300 text-slate-700 hover:bg-slate-200/70'
                : 'border-slate-700 text-slate-300 hover:bg-slate-800'
          }`}
          title="Separate the 3D sculpted layers in space"
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Layers</span>
        </button>

        <div className={`hidden lg:block w-px h-5 ${dividerClass}`} />

        {/* Back Finish */}
        <div className="flex items-center gap-2 shrink-0">
          <span className={`text-xs font-medium ${labelClass}`}>Back</span>
          <div className={`flex items-center p-0.5 rounded-lg ${segBg}`}>
            <button
              type="button"
              onClick={() => setBack('double-sided')}
              className={`px-2 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                config.backFinish === 'double-sided' ? segActive : segIdle
              }`}
            >
              Double
            </button>
            <button
              type="button"
              onClick={() => setBack('titanium')}
              className={`px-2 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                config.backFinish === 'titanium' ? segActive : segIdle
              }`}
            >
              Titanium
            </button>
          </div>
        </div>

        {/* Backdrop Swatches */}
        <div className="flex items-center gap-1.5 shrink-0">
          <span className={`text-xs font-medium mr-0.5 ${labelClass}`}>
            Stage
          </span>
          {(
            [
              { id: 'obsidian', label: 'Obsidian', color: '#070b14' },
              { id: 'navy', label: 'Sapphire Navy', color: '#0b2452' },
              { id: 'light', label: 'Light Landing', color: '#f2f5fa' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setBackdrop(item.id)}
              title={item.label}
              aria-label={`Set stage backdrop to ${item.label}`}
              className={`w-5 h-5 rounded-full border transition-transform cursor-pointer shrink-0 ${
                config.backdrop === item.id
                  ? 'ring-2 ring-sky-400 scale-110 border-white'
                  : 'border-slate-500/70 hover:scale-105'
              }`}
              style={{ backgroundColor: item.color }}
            />
          ))}
        </div>

        {/* Reset Camera */}
        <button
          type="button"
          onClick={onResetCamera}
          title="Reset camera angle (R)"
          aria-label="Reset camera angle"
          className={`p-1.5 rounded-lg border transition-colors cursor-pointer shrink-0 ${
            isLight
              ? 'border-slate-300 text-slate-600 hover:text-slate-950 hover:bg-slate-200/60'
              : 'border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800'
          }`}
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
