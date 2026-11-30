import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ChevronDown,
  ChevronUp,
  Layers,
  Moon,
  Orbit,
  Pause,
  Play,
  RotateCcw,
  Scan,
  ShoppingBag,
  Sun,
  X,
} from 'lucide-react';
import HeadphoneScene from './HeadphoneScene';
import ArViewModal from './ArViewModal';
import { FINISH_LIST, HEADPHONE_FINISHES, HOTSPOT_SPECS, PRODUCTS } from '../data/catalog';
import { FinishId, LightingMood, Product, ThemeMode } from '../types';

interface HeroShowcaseProps {
  theme: ThemeMode;
  finishId: FinishId;
  onChangeFinish: (id: FinishId) => void;
  onAddFlagshipToCart: (finishId: FinishId) => void;
  onQuickViewFlagship: (product: Product) => void;
}

export default function HeroShowcase({
  theme,
  finishId,
  onChangeFinish,
  onAddFlagshipToCart,
  onQuickViewFlagship,
}: HeroShowcaseProps) {
  const [isExploded, setIsExploded] = useState(false);
  const [activeHotspotId, setActiveHotspotId] = useState<string | null>(null);
  const [controlsCollapsed, setControlsCollapsed] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const [isAutoSpin, setIsAutoSpin] = useState(false);
  const [isOrbiting360, setIsOrbiting360] = useState(false);
  const [orbit360Trigger, setOrbit360Trigger] = useState(0);
  const [arModalOpen, setArModalOpen] = useState(false);
  const [lightingMood, setLightingMood] = useState<LightingMood>('studio-light');

  const scrollProgressRef = useRef(0);
  const sectionRef = useRef<HTMLElement>(null);
  const reducedMotion = !!useReducedMotion();

  const activeFinish = HEADPHONE_FINISHES[finishId];
  const flagshipProduct = PRODUCTS[0];
  const activeHotspot = HOTSPOT_SPECS.find((h) => h.id === activeHotspotId) ?? null;
  const isStudioWhiteHero = theme === 'light' && lightingMood === 'studio-light';

  // Track vertical scroll for smooth 3D headphone scroll response
  useEffect(() => {
    const handleScroll = () => {
      if (!sectionRef.current) return;
      const rect = sectionRef.current.getBoundingClientRect();
      const progress = Math.min(Math.max(-rect.top / Math.max(rect.height, 1), 0), 1);
      scrollProgressRef.current = progress;
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Keyboard shortcut 'H' to toggle bottom control dock
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key.toLowerCase() === 'h' &&
        !['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)
      ) {
        setControlsCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleToggleExplode = () => {
    setIsExploded((prev) => {
      const next = !prev;
      if (next && !activeHotspotId) {
        setActiveHotspotId('drivers');
      } else if (!next) {
        setActiveHotspotId(null);
      }
      return next;
    });
  };

  const handleToggle360View = () => {
    if (isOrbiting360) {
      setIsOrbiting360(false);
    } else {
      setIsOrbiting360(true);
      setOrbit360Trigger((n) => n + 1);
    }
  };

  return (
    <section
      id="showcase"
      ref={sectionRef}
      className={`${
        lightingMood === 'neon-night' ? 'dark ' : ''
      }relative h-[860px] lg:h-screen lg:min-h-[760px] lg:max-h-[960px] w-full overflow-hidden bg-[var(--surface-page)] pt-16 transition-colors duration-300`}
    >
      {/* Subtle studio & neon ambient backdrops with smooth mood crossfade */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${
          lightingMood === 'studio-light' ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background: isStudioWhiteHero
            ? `radial-gradient(circle at 58% 46%, rgba(255,255,255,0.98) 0%, ${activeFinish.rimLightColor}14 36%, rgba(244,244,246,1) 76%)`
            : `radial-gradient(circle at 58% 46%, ${activeFinish.rimLightColor}22 0%, rgba(24,24,27,0.42) 38%, rgba(9,9,11,1) 74%)`,
        }}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${
          lightingMood === 'neon-night' ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background:
            'radial-gradient(circle at 58% 46%, rgba(6,182,212,0.24) 0%, rgba(168,85,247,0.16) 28%, rgba(5,7,20,1) 74%)',
        }}
      />

      {/* Full-Viewport Unobstructed 3D Canvas */}
      <div className="absolute inset-0 top-14">
        <HeadphoneScene
          theme={theme}
          finishId={finishId}
          lightingMood={lightingMood}
          isExploded={isExploded}
          activeHotspotId={activeHotspotId}
          onSelectHotspot={setActiveHotspotId}
          resetSignal={resetSignal}
          isAutoSpin={isAutoSpin}
          isOrbiting360={isOrbiting360}
          orbit360Trigger={orbit360Trigger}
          onOrbit360End={() => setIsOrbiting360(false)}
          scrollProgressRef={scrollProgressRef}
          reducedMotion={reducedMotion}
        />
      </div>

      {/* Floating 3D Lighting Mood, AR View & 360° View Controls */}
      <div className="pointer-events-none absolute top-24 right-6 z-20 flex flex-wrap items-center justify-end gap-2 lg:right-10">
        <div
          role="group"
          aria-label="3D scene lighting preset"
          className="pointer-events-auto inline-flex items-center gap-1 rounded-xl glass-panel p-1"
        >
          <button
            type="button"
            onClick={() => setLightingMood('studio-light')}
            aria-pressed={lightingMood === 'studio-light'}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap shrink-0 cursor-pointer ${
              lightingMood === 'studio-light'
                ? 'bg-[var(--cta-bg)] text-[var(--cta-text)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Sun className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Studio Light</span>
          </button>
          <button
            type="button"
            onClick={() => setLightingMood('neon-night')}
            aria-pressed={lightingMood === 'neon-night'}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap shrink-0 cursor-pointer ${
              lightingMood === 'neon-night'
                ? 'bg-cyan-400 text-zinc-950'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Moon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Neon Night</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setArModalOpen((prev) => !prev)}
          aria-pressed={arModalOpen}
          aria-label="Open Augmented Reality QR code viewer"
          className={`pointer-events-auto inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap shrink-0 cursor-pointer ${
            arModalOpen
              ? 'border border-cyan-500/60 bg-zinc-950/90 text-cyan-300 shadow-[0_12px_32px_rgba(6,182,212,0.2)]'
              : 'glass-panel text-[var(--text-primary)] hover:border-[var(--border-strong)]'
          }`}
        >
          <Scan className="h-4 w-4 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
          <span>AR View</span>
        </button>

        <button
          type="button"
          onClick={handleToggle360View}
          aria-pressed={isOrbiting360}
          aria-label={isOrbiting360 ? 'Stop 360 degree camera orbit' : 'Start 8-second 360 degree camera orbit'}
          className={`pointer-events-auto relative overflow-hidden inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap shrink-0 cursor-pointer ${
            isOrbiting360
              ? 'border border-cyan-500/60 bg-zinc-950/90 text-cyan-300 shadow-[0_12px_32px_rgba(6,182,212,0.2)]'
              : 'glass-panel text-[var(--text-primary)] hover:border-[var(--border-strong)]'
          }`}
        >
          <Orbit
            className={`h-4 w-4 ${isOrbiting360 && !reducedMotion ? 'animate-spin' : ''}`}
            style={isOrbiting360 && !reducedMotion ? { animationDuration: '4s' } : undefined}
            aria-hidden="true"
          />
          <span>{isOrbiting360 ? '360° Orbiting' : '360° View'}</span>
          {isOrbiting360 && !reducedMotion && (
            <motion.span
              key={orbit360Trigger}
              aria-hidden="true"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 8, ease: 'linear' }}
              className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-cyan-500 dark:bg-cyan-400"
            />
          )}
        </button>
      </div>

      {/* Top-Left Editorial Anchor (pointer-events-none wrapper so 3D canvas remains draggable) */}
      <div className="pointer-events-none relative z-10 mx-auto flex h-full max-w-[1440px] flex-col justify-between px-6 pt-8 pb-28 lg:px-10 lg:pt-12">
        <div className="max-w-md space-y-5">
          <div
            className={`flex items-center gap-2 text-xs font-medium tracking-wider ${
              isStudioWhiteHero ? 'text-zinc-600' : 'text-zinc-400'
            }`}
          >
            <span>Valence One</span>
            <span aria-hidden="true">·</span>
            <span>Active Acoustic Architecture</span>
          </div>

          <h1
            className={`font-display text-4xl font-semibold tracking-tight sm:text-5xl lg:text-[3.5rem] lg:leading-[1.06] text-balance ${
              isStudioWhiteHero ? 'text-zinc-950' : 'text-white'
            }`}
          >
            Sound Sculpted in Pure Silence.
          </h1>

          <p
            className={`text-sm leading-relaxed sm:text-base max-w-sm ${
              isStudioWhiteHero ? 'text-zinc-600' : 'text-zinc-400'
            }`}
          >
            40 mm beryllium transducers housed in CNC-milled enclosures with adaptive 8-microphone isolation and lossless USB-C audio.
          </p>

          <div className="pointer-events-auto flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onAddFlagshipToCart(finishId)}
              className={`inline-flex items-center gap-2.5 rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap shrink-0 cursor-pointer ${
                isStudioWhiteHero
                  ? 'bg-zinc-950 text-white hover:bg-zinc-800'
                  : 'bg-zinc-100 text-zinc-950 hover:bg-white'
              }`}
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span>Add to Cart</span>
              <span aria-hidden="true">·</span>
              <span
                className={`inline-block h-2.5 w-2.5 rounded-full ring-1 ${
                  isStudioWhiteHero ? 'ring-white/40' : 'ring-black/25'
                }`}
                style={{ backgroundColor: activeFinish.swatchHex }}
                aria-hidden="true"
              />
              <span
                className={`font-medium ${
                  isStudioWhiteHero ? 'text-zinc-300' : 'text-zinc-700'
                }`}
              >
                {activeFinish.name}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">${activeFinish.price}</span>
            </button>

            <button
              type="button"
              onClick={() => onQuickViewFlagship(flagshipProduct)}
              className={`inline-flex items-center rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap shrink-0 cursor-pointer ${
                isStudioWhiteHero
                  ? 'border-zinc-950/15 bg-white/85 text-zinc-900 hover:border-zinc-950/35 hover:bg-white'
                  : 'border-white/15 bg-zinc-950/75 text-zinc-200 hover:border-white/35 hover:text-white'
              }`}
            >
              Full Specifications
            </button>
          </div>
        </div>

        {/* Active Hotspot Spec Callout (bottom-left above dock when Exploded View pin is selected) */}
        <div className="pointer-events-none flex items-end justify-between">
          <AnimatePresence mode="wait">
            {isExploded && activeHotspot && (
              <motion.div
                key={activeHotspot.id}
                initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
                transition={{ duration: 0.2 }}
                className="pointer-events-auto w-full max-w-xs rounded-xl glass-panel p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div
                      className={`flex items-center gap-2 text-xs font-mono tabular-nums ${
                        isStudioWhiteHero ? 'text-cyan-700' : 'text-cyan-400'
                      }`}
                    >
                      <span>{activeHotspot.index}</span>
                      <span aria-hidden="true">·</span>
                      <span>{activeHotspot.metric}</span>
                    </div>
                    <h2
                      className={`mt-1 font-display text-base font-semibold ${
                        isStudioWhiteHero ? 'text-zinc-950' : 'text-white'
                      }`}
                    >
                      {activeHotspot.title}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveHotspotId(null)}
                    aria-label="Close hotspot detail"
                    className={`rounded-md p-1 transition-colors cursor-pointer ${
                      isStudioWhiteHero
                        ? 'text-zinc-500 hover:bg-zinc-950/5 hover:text-zinc-950'
                        : 'text-zinc-400 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <p
                  className={`mt-2 text-xs leading-relaxed ${
                    isStudioWhiteHero ? 'text-zinc-600' : 'text-zinc-300'
                  }`}
                >
                  {activeHotspot.description}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Collapsible Unified Bottom Control Dock */}
      <div className="pointer-events-none absolute bottom-5 left-1/2 z-30 w-full max-w-[min(860px,94vw)] -translate-x-1/2 px-2">
        <div className="flex flex-col items-center">
          <button
            type="button"
            onClick={() => setControlsCollapsed((prev) => !prev)}
            aria-expanded={!controlsCollapsed}
            className={`pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
              isStudioWhiteHero
                ? 'border-zinc-950/15 bg-white/90 text-zinc-700 hover:border-zinc-950/30 hover:text-zinc-950 shadow-sm'
                : 'border-white/12 bg-zinc-950/90 text-zinc-300 hover:border-white/30 hover:text-white'
            }`}
          >
            {controlsCollapsed ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Show Studio Controls</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hide Controls</span>
              </>
            )}
          </button>

          <AnimatePresence initial={false}>
            {!controlsCollapsed && (
              <motion.div
                initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 18 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-auto w-full rounded-2xl glass-panel px-4 py-3 sm:px-5"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  {/* Live 3D Color Swatches */}
                  <div className="flex items-center justify-between gap-4 sm:justify-start">
                    <div className="flex items-center gap-2.5" role="radiogroup" aria-label="Headphone Finish">
                      {FINISH_LIST.map((item) => {
                        const selected = item.id === finishId;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            aria-label={`${item.name} finish`}
                            onClick={() => onChangeFinish(item.id)}
                            className={`relative h-8 w-8 rounded-full transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer ${
                              selected
                                ? isStudioWhiteHero
                                  ? 'scale-110 ring-2 ring-zinc-950 ring-offset-2 ring-offset-white'
                                  : 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-zinc-950'
                                : isStudioWhiteHero
                                ? 'opacity-85 hover:opacity-100 hover:scale-105 ring-1 ring-zinc-950/25'
                                : 'opacity-80 hover:opacity-100 hover:scale-105 ring-1 ring-white/25'
                            }`}
                            style={{ backgroundColor: item.swatchHex }}
                          />
                        );
                      })}
                    </div>

                    <div
                      className={`min-w-[130px] border-l pl-3.5 ${
                        isStudioWhiteHero ? 'border-zinc-950/10' : 'border-white/10'
                      }`}
                    >
                      <div
                        className={`text-xs font-semibold whitespace-nowrap ${
                          isStudioWhiteHero ? 'text-zinc-950' : 'text-white'
                        }`}
                      >
                        {activeFinish.name}
                      </div>
                      <div
                        className={`font-mono text-[11px] tabular-nums whitespace-nowrap ${
                          isStudioWhiteHero ? 'text-zinc-600' : 'text-zinc-400'
                        }`}
                      >
                        {activeFinish.sku} · ${activeFinish.price}
                      </div>
                    </div>
                  </div>

                  {/* Exploded View, Auto-Spin & Reset View Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setIsOrbiting360(false);
                        setIsAutoSpin((prev) => !prev);
                      }}
                      aria-pressed={isAutoSpin}
                      aria-label={isAutoSpin ? 'Pause auto-spin rotation' : 'Play auto-spin rotation'}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap shrink-0 cursor-pointer ${
                        isAutoSpin
                          ? isStudioWhiteHero
                            ? 'bg-cyan-600/12 text-cyan-800 border border-cyan-600/40'
                            : 'bg-cyan-400/15 text-cyan-300 border border-cyan-400/45'
                          : isStudioWhiteHero
                          ? 'bg-white text-zinc-800 border border-zinc-950/15 hover:border-zinc-950/35 hover:text-zinc-950'
                          : 'bg-zinc-900 text-zinc-200 border border-white/15 hover:border-white/35 hover:text-white'
                      }`}
                    >
                      {isAutoSpin ? (
                        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{isAutoSpin ? 'Pause Spin' : 'Auto-Spin'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleToggleExplode}
                      aria-pressed={isExploded}
                      className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap shrink-0 cursor-pointer ${
                        isExploded
                          ? 'bg-cyan-500 text-white hover:bg-cyan-600 dark:bg-cyan-400 dark:text-zinc-950 dark:hover:bg-cyan-300'
                          : isStudioWhiteHero
                          ? 'bg-white text-zinc-900 border border-zinc-950/15 hover:border-zinc-950/35'
                          : 'bg-zinc-900 text-zinc-100 border border-white/15 hover:border-white/35'
                      }`}
                    >
                      <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isExploded ? 'Assemble View' : 'Exploded View'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsAutoSpin(false);
                        setIsOrbiting360(false);
                        setResetSignal((n) => n + 1);
                      }}
                      aria-label="Reset 3D camera and model view"
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap shrink-0 cursor-pointer ${
                        isStudioWhiteHero
                          ? 'border-zinc-950/15 bg-white text-zinc-800 hover:border-zinc-950/35 hover:text-zinc-950'
                          : 'border-white/15 bg-zinc-900 text-zinc-200 hover:border-white/35 hover:text-white'
                      }`}
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Reset View</span>
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <ArViewModal
        isOpen={arModalOpen}
        activeFinish={activeFinish}
        onClose={() => setArModalOpen(false)}
      />
    </section>
  );
}
