import { useEffect } from 'react';
import { X } from 'lucide-react';
import { EarthGlobe } from '../three/EarthGlobe';

interface ExploreEarthModalProps {
  emblemUrl: string;
  onClose: () => void;
}

export function ExploreEarthModal({
  emblemUrl,
  onClose,
}: ExploreEarthModalProps) {
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#020611] text-slate-100 select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Explore Earth in full screen"
    >
      {/* Fullscreen Interactive Earth Canvas */}
      <div className="absolute inset-0 w-full h-full">
        <EarthGlobe mode="overlay" theme="dark" />
      </div>

      {/* Minimal Top Bar */}
      <header className="fixed top-0 left-0 right-0 z-20 flex items-center justify-between gap-4 px-6 py-5 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-3">
          <img
            src={emblemUrl}
            alt=""
            referrerPolicy="no-referrer"
            className="w-8 h-8 object-contain"
          />
          <div>
            <div className="font-display text-sm font-bold tracking-tight text-white">
              LEO ACCESS
            </div>
            <div className="text-xs text-slate-400">
              Global Network · Drag to orbit · Scroll to zoom
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="pointer-events-auto inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-[#0b1326]/92 border border-slate-700/80 text-slate-100 hover:bg-slate-800 hover:border-sky-400/50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>Close</span>
          <span className="font-mono-tabular text-[11px] text-slate-400">
            ESC
          </span>
          <X className="w-3.5 h-3.5" />
        </button>
      </header>
    </div>
  );
}
