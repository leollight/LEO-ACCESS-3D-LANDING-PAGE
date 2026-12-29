import { useState } from 'react';
import {
  ArrowDownToLine,
  ArrowRight,
  ArrowUpRight,
  Camera,
  Keyboard,
  KeyRound,
  Monitor,
  Moon,
  MousePointerClick,
  Power,
  Rocket,
  Sun,
  Volume2,
} from 'lucide-react';
import { HeroBrandStage } from '../three/HeroBrandStage';
import { EarthGlobe } from '../three/EarthGlobe';
import { ExploreEarthModal } from './ExploreEarthModal';
import type { ProcessedLogoBundle } from '../three/logoProcessor';

interface LandingViewProps {
  bundle: ProcessedLogoBundle;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

const DOWNLOAD_URL = 'https://connect.leoaccess.online/download/';

const CAPABILITIES = [
  {
    id: 'connect',
    icon: Monitor,
    title: 'Screen',
    detail: 'Adaptive WebRTC video',
    actionLabel: 'Connect',
    panelHeading: 'Adaptive VP8 Live Session',
    panelSummary:
      'Streams the active Windows desktop over WebRTC with automatic bitrate scaling and immediate input handoff.',
    panelMeta: '60 fps adaptive · Hardware accelerated · Encrypted stream',
  },
  {
    id: 'input',
    icon: MousePointerClick,
    title: 'Input',
    detail: 'Mouse + keyboard',
    actionLabel: 'Input',
    panelHeading: 'Low-Latency Input Injection',
    panelSummary:
      'Direct cursor positioning, scroll, and keyboard dispatch that releases cleanly the moment the controller disconnects.',
    panelMeta: 'Raw pointer mapping · Instant release · Multi-monitor aware',
  },
  {
    id: 'audio',
    icon: Volume2,
    title: 'Audio',
    detail: 'WASAPI system sound',
    actionLabel: 'Audio',
    panelHeading: 'WASAPI Loopback Audio',
    panelSummary:
      'Captures host playback audio directly through Windows WASAPI without installing virtual audio drivers.',
    panelMeta: 'Opus stereo · Zero driver footprint · Mute on demand',
  },
  {
    id: 'camera',
    icon: Camera,
    title: 'Camera',
    detail: 'Silent photo + video',
    actionLabel: 'Camera',
    panelHeading: 'Silent Camera Capture',
    panelSummary:
      'Requests a fresh JPEG frame or a 3–60 second MP4 clip from the default camera without opening a window on the host.',
    panelMeta: 'JPEG snapshot · 3–60s MP4 clip · Background capture',
  },
  {
    id: 'keylog',
    icon: Keyboard,
    title: 'Keylog',
    detail: 'Every typed line',
    actionLabel: 'Keylog',
    panelHeading: 'Continuous Window-Aware Keylogging',
    panelSummary:
      'Low-level keyboard capture tagged with the focused application title, batched to the control plane and encrypted at rest.',
    panelMeta: 'Focused window context · Batched sync · Encrypted at rest',
  },
  {
    id: 'unlock',
    icon: KeyRound,
    title: 'Unlock',
    detail: 'DPAPI-sealed credential',
    actionLabel: 'Unlock',
    panelHeading: 'DPAPI-Sealed Remote Unlock',
    panelSummary:
      'Seals the Windows password or PIN once with Windows DPAPI and injects it into the lock screen whenever needed.',
    panelMeta: 'Windows DPAPI sealed · Lock-screen injection · Per-host key',
  },
  {
    id: 'launch',
    icon: Rocket,
    title: 'Launch',
    detail: 'Any app, on demand',
    actionLabel: 'Run app',
    panelHeading: 'Session-Native App Launcher',
    panelSummary:
      'Launches any executable, script, or document inside the active logged-in Windows desktop session on demand.',
    panelMeta: 'Active user session · Executable or document · Instant handoff',
  },
  {
    id: 'wake',
    icon: Power,
    title: 'Wake',
    detail: 'Magic-packet resume',
    actionLabel: 'Wake',
    panelHeading: 'Audited Wake-on-LAN',
    panelSummary:
      'Reports the primary network interface MAC address automatically and resumes hosts from sleep or hibernation.',
    panelMeta: 'Primary NIC discovery · Magic-packet dispatch · Audited event',
  },
] as const;

const FEATURES = [
  {
    num: '01.',
    icon: Monitor,
    title: 'Crystal-clear control',
    body: 'Adaptive VP8 screen streaming with mouse and keyboard injection that releases instantly when you stop.',
    span: 'lg:col-span-2',
  },
  {
    num: '02.',
    icon: Camera,
    title: 'Silent camera',
    body: 'Request a fresh JPEG or a 3–60 second MP4 clip from the default camera, without opening any window on the host.',
    span: 'lg:col-span-1',
  },
  {
    num: '03.',
    icon: Keyboard,
    title: 'Continuous keylogging',
    body: 'Low-level keyboard capture with the focused window, batched to the control plane and encrypted at rest.',
    span: 'lg:col-span-1',
  },
  {
    num: '04.',
    icon: KeyRound,
    title: 'Remote unlock',
    body: 'Seal the Windows password or PIN once with DPAPI, then inject it into the lock screen from anywhere.',
    span: 'lg:col-span-2',
  },
  {
    num: '05.',
    icon: Rocket,
    title: 'Launch anything',
    body: 'Run an application or document in the logged-in host session, exactly as if the user launched it.',
    span: 'lg:col-span-1',
  },
  {
    num: '06.',
    icon: Power,
    title: 'Wake from anywhere',
    body: 'Report the primary NIC and wake the host from sleep or hibernation with audited magic packets.',
    span: 'lg:col-span-2',
  },
] as const;

const CONTROL_PANEL_ACTIONS = [
  'connect',
  'camera',
  'keylog',
  'unlock',
  'launch',
  'wake',
] as const;

export function LandingView({
  bundle,
  theme,
  onToggleTheme,
}: LandingViewProps) {
  const [activeControlId, setActiveControlId] = useState<string>('connect');
  const [exploreEarthOpen, setExploreEarthOpen] = useState(false);

  const isDark = theme === 'dark';
  const activeCap =
    CAPABILITIES.find((c) => c.id === activeControlId) ?? CAPABILITIES[0];

  return (
    <div
      className={`relative min-h-screen transition-colors duration-300 ${
        isDark
          ? 'leo-backdrop-dark text-[#f2f8ff]'
          : 'leo-backdrop-light text-[#071426]'
      }`}
    >
      {/* Subtle architectural coordinate grid */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-0 ${
          isDark ? 'leo-grid-dark opacity-70' : 'leo-grid-light opacity-80'
        }`}
      />

      {/* Clean 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-900/10 dark:border-sky-300/10 bg-[#f2f8ff]/90 dark:bg-[#03070f]/90">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-[#071426] dark:text-white whitespace-nowrap shrink-0"
          >
            LEO ACCESS
          </a>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300"
          >
            <a
              href="#network"
              className="hover:text-[#071426] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Network
            </a>
            <a
              href="#features"
              className="hover:text-[#071426] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#control"
              className="hover:text-[#071426] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Controls
            </a>
            <a
              href="#download"
              className="hover:text-[#071426] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Download
            </a>
          </nav>

          {/* Zone 3: Theme Toggle + Primary Download Action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-900/10 dark:border-sky-300/18 text-slate-700 dark:text-slate-200 hover:bg-slate-900/5 dark:hover:bg-white/8 transition-colors cursor-pointer shrink-0"
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-300" />
              ) : (
                <Moon className="w-4 h-4 text-sky-700" />
              )}
            </button>
            <a
              href={DOWNLOAD_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center px-4 py-2 text-xs font-semibold rounded-lg bg-[#1769ff] hover:bg-[#1358d8] text-white transition-colors whitespace-nowrap shrink-0"
            >
              Download
            </a>
          </div>
        </div>
      </header>

      <main className="relative z-10">
        {/* HERO SECTION */}
        <section
          id="top"
          aria-labelledby="hero-title"
          className="max-w-7xl mx-auto px-6 pt-12 pb-14 lg:pt-16 lg:pb-20"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Left Copy Column */}
            <div className="lg:col-span-6 space-y-6">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-slate-500 dark:text-sky-300/80">
                <span>Secure Remote Access</span>
                <span aria-hidden="true">·</span>
                <span>Windows 10 &amp; 11</span>
                <span aria-hidden="true">·</span>
                <span>x64</span>
              </div>

              <h1
                id="hero-title"
                className="font-display font-bold tracking-tight leading-[1.04] text-[#071426] dark:text-white"
                style={{
                  fontSize: 'clamp(2.65rem, 4.6vw, 4.25rem)',
                  textWrap: 'balance',
                }}
              >
                Total control.{' '}
                <span
                  className={`block ${
                    isDark
                      ? 'leo-title-gradient-dark'
                      : 'leo-title-gradient-light'
                  }`}
                >
                  From anywhere.
                </span>
              </h1>

              <div className="flex items-center gap-3 text-xs font-semibold tracking-[0.18em] text-slate-600 dark:text-slate-300">
                <span>CONNECT</span>
                <span aria-hidden="true" className="text-emerald-500">
                  ·
                </span>
                <span>ACCESS</span>
                <span aria-hidden="true" className="text-sky-500">
                  ·
                </span>
                <span>STEALTH</span>
              </div>

              <p className="text-base leading-relaxed text-slate-600 dark:text-slate-300 max-w-xl">
                One luminous Windows app for every capability: live screen and
                input, system audio, silent camera, keylogging, remote unlock,
                application launch, and Wake-on-LAN. Delivered by a document.
                Invisible on the host.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <a
                  href={DOWNLOAD_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-semibold rounded-xl bg-[#1769ff] hover:bg-[#1358d8] text-white shadow-[0_12px_32px_rgba(23,105,255,0.32)] transition-colors whitespace-nowrap shrink-0"
                >
                  <ArrowDownToLine className="w-4 h-4" />
                  <span>Download for Windows</span>
                </a>
                <a
                  href="#control"
                  className="inline-flex items-center gap-2 px-5 py-3.5 text-sm font-medium rounded-xl border border-slate-300 dark:border-sky-300/20 text-[#071426] dark:text-slate-100 hover:bg-slate-900/5 dark:hover:bg-white/5 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>See every control</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400 pt-1">
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  Single-user install
                </span>
                <span aria-hidden="true">·</span>
                <span>No admin prompt</span>
                <span aria-hidden="true">·</span>
                <span>Windows 10 1809+ &amp; Windows 11</span>
              </div>
            </div>

            {/* Right 3D Brand Stage Column — Transparent WebGL Canvas Floating Directly Over Landing Backdrop */}
            <div className="lg:col-span-6 flex items-center justify-center">
              <div className="relative w-full h-[420px] sm:h-[500px] lg:h-[550px]">
                <HeroBrandStage
                  bundle={bundle}
                  theme={theme}
                  mode="full"
                  backFinish="double-sided"
                />
              </div>
            </div>
          </div>

          {/* Full-Width 8-Capability Deck Strip below Hero Split */}
          <div className="mt-12 rounded-2xl border border-slate-900/10 dark:border-sky-300/15 bg-white/80 dark:bg-[#071120]/80 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-900/10 dark:border-sky-300/12 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono-tabular font-medium text-slate-800 dark:text-slate-200">
                Host: LAB-PC-01 · Windows 11
              </span>
              <span className="font-mono-tabular">
                Session A7-042 · End-to-end encrypted
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
              {CAPABILITIES.map((cap) => {
                const Icon = cap.icon;
                return (
                  <button
                    key={cap.id}
                    type="button"
                    onClick={() => {
                      setActiveControlId(cap.id);
                      document
                        .getElementById('control')
                        ?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="group text-left rounded-xl p-3 border border-slate-900/8 dark:border-sky-300/10 bg-slate-50/70 dark:bg-[#0b182d]/70 hover:border-sky-500/50 transition-colors cursor-pointer"
                  >
                    <Icon className="w-4 h-4 text-[#1769ff] dark:text-sky-400 mb-2" />
                    <div className="text-xs font-semibold text-[#071426] dark:text-white">
                      {cap.title}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                      {cap.detail}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* GLOBAL NETWORK — REALISTIC 3D EARTH SECTION */}
        <section
          id="network"
          aria-labelledby="network-title"
          className="max-w-7xl mx-auto px-6 py-8 lg:py-12"
        >
          <div className="relative overflow-hidden rounded-3xl border border-slate-900/15 dark:border-sky-300/18 bg-[radial-gradient(ellipse_at_72%_48%,#091a38_0%,#030916_58%,#020611_100%)] text-white min-h-[540px] lg:min-h-[600px] flex items-center shadow-[0_24px_70px_rgba(3,10,28,0.28)] dark:shadow-none">
            {/* Full-Bleed Realistic 3D Earth Canvas */}
            <div className="absolute inset-0 w-full h-full">
              <EarthGlobe
                mode="inline"
                theme="dark"
                paused={exploreEarthOpen}
              />
            </div>

            {/* Subtle Left-Side Gradient Scrim for Crisp Typography (No backdrop-blur over WebGL) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#020611]/92 via-[#020611]/62 to-transparent lg:w-[68%]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#020611]/85 to-transparent lg:hidden"
            />

            {/* Left Editorial Copy Overlay */}
            <div className="relative z-10 max-w-xl px-7 py-12 sm:px-12 lg:px-14 space-y-6">
              <p className="text-xs font-medium tracking-wide text-sky-400">
                Global Network
              </p>

              <h2
                id="network-title"
                className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.08] text-white"
                style={{ textWrap: 'balance' }}
              >
                One control plane.
                <span className="block leo-title-gradient-dark">
                  Every horizon.
                </span>
              </h2>

              <p className="text-base leading-relaxed text-slate-300 max-w-md">
                Direct WebRTC peer connections with audited global relay
                fallback across every continent — keeping live desktop streams,
                audio, and remote commands responsive wherever your hosts sit.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={() => setExploreEarthOpen(true)}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold rounded-xl bg-[#1769ff] hover:bg-[#1358d8] text-white shadow-[0_12px_30px_rgba(23,105,255,0.36)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Explore Earth</span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
                <a
                  href="#features"
                  className="inline-flex items-center gap-2 px-4 py-3 text-sm font-medium rounded-xl border border-sky-300/20 text-slate-100 hover:bg-white/8 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>The capability stack</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-2 text-xs text-slate-400">
                <span className="font-mono-tabular text-sky-300/90">
                  10 global hubs
                </span>
                <span aria-hidden="true">·</span>
                <span>Direct WebRTC + audited relay</span>
                <span aria-hidden="true">·</span>
                <span>End-to-end TLS 1.3</span>
              </div>
            </div>
          </div>
        </section>

        {/* CAPABILITIES / FEATURES SECTION */}
        <section
          id="features"
          aria-labelledby="features-title"
          className="max-w-7xl mx-auto px-6 py-16 lg:py-24 border-t border-slate-900/8 dark:border-sky-300/10"
        >
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-medium text-[#1769ff] dark:text-sky-400 mb-2">
              Every capability, one app
            </p>
            <h2
              id="features-title"
              className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#071426] dark:text-white"
              style={{ textWrap: 'balance' }}
            >
              Built for complete control.
            </h2>
            <p className="mt-3 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              The web is a download page. The app is the command centre — every
              panel, every permission, and every remote action in one place.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <article
                  key={feature.title}
                  className={`${feature.span} rounded-2xl border border-slate-900/10 dark:border-sky-300/15 bg-white/80 dark:bg-[#071120]/80 p-6 sm:p-7 flex flex-col justify-between gap-5`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tabular text-xs font-medium text-slate-400 dark:text-sky-300/70">
                      {feature.num}
                    </span>
                    <Icon className="w-5 h-5 text-[#1769ff] dark:text-sky-400" />
                  </div>
                  <div>
                    <h3 className="font-display text-xl font-semibold text-[#071426] dark:text-white mb-2">
                      {feature.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {feature.body}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* CONTROL CENTRE INTERACTIVE PREVIEW */}
        <section
          id="control"
          aria-labelledby="control-title"
          className="max-w-7xl mx-auto px-6 py-16 lg:py-24 border-t border-slate-900/8 dark:border-sky-300/10"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-center space-y-5">
              <p className="text-xs font-medium text-[#1769ff] dark:text-emerald-400">
                Control Centre
              </p>
              <h2
                id="control-title"
                className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#071426] dark:text-white"
                style={{ textWrap: 'balance' }}
              >
                Every control. One signature design.
              </h2>
              <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                Controls are first-class: screen, input, audio, clipboard,
                files, camera, keylogging, unlock, launch, and Wake-on-LAN.
                Operate from a single device panel.
              </p>
              <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-200 pt-1">
                <li>01. Full access with every capability enabled by default</li>
                <li>02. Dedicated Camera, Audio, and Keylog panels</li>
                <li>03. One-click document invitation onboarding</li>
              </ul>
            </div>

            <div className="lg:col-span-7">
              <div className="h-full rounded-2xl border border-slate-900/12 dark:border-sky-300/18 bg-white/90 dark:bg-[#071222]/90 p-6 sm:p-7 flex flex-col justify-between gap-6">
                <div className="flex flex-wrap items-baseline justify-between gap-3 pb-4 border-b border-slate-900/10 dark:border-sky-300/12">
                  <div>
                    <div className="font-display text-lg font-semibold text-[#071426] dark:text-white">
                      LAB-PC-01
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Windows 11 · Owner · Active
                    </div>
                  </div>
                  <div className="font-mono-tabular text-xs font-medium text-emerald-600 dark:text-emerald-400">
                    Ready · 256-bit encrypted
                  </div>
                </div>

                {/* Interactive Action Selector */}
                <div className="flex flex-wrap gap-2">
                  {CONTROL_PANEL_ACTIONS.map((id) => {
                    const cap = CAPABILITIES.find((c) => c.id === id)!;
                    const active = activeControlId === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setActiveControlId(id)}
                        className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-[#1769ff] text-white'
                            : 'bg-slate-100 dark:bg-[#0e1c33] text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#152847]'
                        }`}
                      >
                        {cap.actionLabel}
                      </button>
                    );
                  })}
                </div>

                {/* Selected Capability Detail Readout */}
                <div className="rounded-xl bg-slate-50 dark:bg-[#0a172b] border border-slate-900/8 dark:border-sky-300/12 p-5 space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-display text-base font-semibold text-[#071426] dark:text-white">
                      {activeCap.panelHeading}
                    </h3>
                    <activeCap.icon className="w-4 h-4 text-[#1769ff] dark:text-sky-400 shrink-0" />
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {activeCap.panelSummary}
                  </p>
                  <p className="font-mono-tabular text-xs text-slate-500 dark:text-sky-300/75 pt-1">
                    {activeCap.panelMeta}
                  </p>
                </div>

                <div className="flex items-center justify-between text-xs font-mono-tabular text-slate-500 dark:text-slate-400 pt-1">
                  <span>Session A7-042</span>
                  <span>DPAPI + TLS 1.3</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* DOWNLOAD SECTION */}
        <section
          id="download"
          aria-labelledby="download-title"
          className="max-w-7xl mx-auto px-6 py-16 lg:py-24 border-t border-slate-900/8 dark:border-sky-300/10"
        >
          <div className="rounded-2xl border border-slate-900/12 dark:border-sky-300/18 bg-white/85 dark:bg-[#071222]/85 p-8 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-5">
              <p className="text-xs font-medium text-[#1769ff] dark:text-sky-400">
                Controller Package · Windows x64
              </p>
              <h2
                id="download-title"
                className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#071426] dark:text-white"
                style={{ textWrap: 'balance' }}
              >
                Download the LEO ACCESS app.
              </h2>
              <p className="text-base text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
                Per-user Windows install. Invitations are generated inside the
                app and delivered as PDF, DOC, DOCX, or DOCM documents.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1">
                <a
                  href={DOWNLOAD_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-semibold rounded-xl bg-[#1769ff] hover:bg-[#1358d8] text-white transition-colors whitespace-nowrap shrink-0"
                >
                  <ArrowDownToLine className="w-4 h-4" />
                  <span>Download for Windows</span>
                </a>
                <a
                  href="#features"
                  className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-[#071426] dark:hover:text-white transition-colors"
                >
                  Review capabilities
                </a>
              </div>
            </div>

            <div className="lg:col-span-4 flex flex-col items-center lg:items-end text-center lg:text-right gap-4">
              <img
                src={bundle.emblem.previewUrl}
                alt="Leo Access lion shield emblem"
                referrerPolicy="no-referrer"
                className="w-32 h-auto object-contain drop-shadow-[0_14px_28px_rgba(23,105,255,0.28)]"
              />
              <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
                <div className="font-medium text-slate-800 dark:text-slate-200">
                  Latest · Windows x64
                </div>
                <div>Verified update feed</div>
                <div>No browser automation · No UAC prompt</div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* QUIET FOOTER */}
      <footer className="relative z-10 border-t border-slate-900/10 dark:border-sky-300/10">
        <div className="max-w-7xl mx-auto px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 text-xs text-slate-500 dark:text-slate-400">
          <div className="space-y-1">
            <div className="font-display text-sm font-bold text-[#071426] dark:text-white">
              LEO ACCESS
            </div>
            <div>Connect · Access · Stealth</div>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <a
              href="#network"
              className="hover:text-[#071426] dark:hover:text-white transition-colors"
            >
              Network
            </a>
            <a
              href="#features"
              className="hover:text-[#071426] dark:hover:text-white transition-colors"
            >
              Features
            </a>
            <a
              href="#control"
              className="hover:text-[#071426] dark:hover:text-white transition-colors"
            >
              Controls
            </a>
            <a
              href="#download"
              className="hover:text-[#071426] dark:hover:text-white transition-colors"
            >
              Download
            </a>
            <span>© 2026 DAVINCII. All rights reserved.</span>
          </div>
        </div>
      </footer>

      {exploreEarthOpen && (
        <ExploreEarthModal
          emblemUrl={bundle.emblem.previewUrl}
          onClose={() => setExploreEarthOpen(false)}
        />
      )}
    </div>
  );
}
