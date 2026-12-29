import { useCallback, useEffect, useState } from 'react';
import { LandingView } from './components/LandingView';
import {
  LOGO_ASSET_URL,
  processLogoAsset,
  type ProcessedLogoBundle,
} from './three/logoProcessor';

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [bundle, setBundle] = useState<ProcessedLogoBundle | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Sync Tailwind v4 `.dark` class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Process attached logo once into clean alpha cutouts, PBR maps & 3D layer masks
  useEffect(() => {
    let active = true;
    processLogoAsset(LOGO_ASSET_URL)
      .then((result) => {
        if (active) setBundle(result);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load and cut out the logo asset.'
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  if (!bundle && !error) {
    return (
      <div className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-[#03070f] text-slate-200 gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-sky-400/30 border-t-sky-400 animate-spin" />
        <p className="font-display text-sm font-medium tracking-wide text-slate-300">
          Preparing 3D Leo Access emblem...
        </p>
      </div>
    );
  }

  if (error || !bundle) {
    return (
      <div className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-[#03070f] p-6 text-center">
        <p className="font-display text-base font-semibold text-white mb-2">
          Could not initialize 3D emblem
        </p>
        <p className="text-sm text-slate-400 max-w-md">{error}</p>
      </div>
    );
  }

  return (
    <LandingView
      bundle={bundle}
      theme={theme}
      onToggleTheme={handleToggleTheme}
    />
  );
}
