import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Cable, Cpu, ShieldCheck, Zap } from 'lucide-react';
import { getVariantBatteryEstimate, VARIANT_SWATCH_HEX } from '../data/catalog';
import { Product } from '../types';

interface BatteryLifeWidgetProps {
  product: Product;
  selectedVariant: string;
}

const TOTAL_SEGMENTS = 10;

export default function BatteryLifeWidget({
  product,
  selectedVariant,
}: BatteryLifeWidgetProps) {
  const [ancEnabled, setAncEnabled] = useState(true);
  const reducedMotion = !!useReducedMotion();

  useEffect(() => {
    setAncEnabled(true);
  }, [product.id]);

  const estimate = getVariantBatteryEstimate(product, selectedVariant);
  const swatchHex = VARIANT_SWATCH_HEX[selectedVariant];

  const hasAncToggle =
    estimate.status === 'battery' && typeof estimate.ancOffHours === 'number';
  const displayedHours =
    estimate.status === 'battery' && estimate.hours !== null
      ? hasAncToggle && !ancEnabled
        ? estimate.ancOffHours!
        : estimate.hours
      : null;

  const fillRatio =
    displayedHours !== null
      ? Math.min(Math.max(displayedHours / estimate.maxHours, 0.08), 1)
      : 1;
  const activeSegments =
    displayedHours !== null
      ? Math.max(1, Math.round(fillRatio * TOTAL_SEGMENTS))
      : TOTAL_SEGMENTS;

  const renderStatusIcon = () => {
    if (estimate.status === 'battery') {
      return (
        <div
          className="flex items-center gap-[1.5px]"
          aria-hidden="true"
        >
          <div className="relative h-3.5 w-6 overflow-hidden rounded-[3px] border border-[var(--border-strong)] bg-[var(--surface-control-muted)] p-[1.5px]">
            <motion.div
              initial={false}
              animate={{ scaleX: fillRatio }}
              transition={
                reducedMotion
                  ? { duration: 0 }
                  : { duration: 0.3, ease: [0.16, 1, 0.3, 1] }
              }
              style={{ transformOrigin: 'left center' }}
              className={`h-full w-full rounded-[1.5px] ${
                fillRatio >= 0.78
                  ? 'bg-emerald-500 dark:bg-emerald-400'
                  : 'bg-cyan-500 dark:bg-cyan-400'
              }`}
            />
          </div>
          <span className="h-1.5 w-[2px] rounded-r-sm bg-[var(--border-strong)]" />
        </div>
      );
    }
    if (estimate.status === 'wired') {
      return <Cable className="h-4 w-4 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />;
    }
    if (estimate.status === 'bus-powered') {
      return <Cpu className="h-4 w-4 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />;
    }
    return <ShieldCheck className="h-4 w-4 text-[var(--text-secondary)]" aria-hidden="true" />;
  };

  return (
    <div
      role="region"
      aria-label="Estimated battery life for selected variant"
      aria-live="polite"
      className="shrink-0 border-t border-[var(--border-subtle)] bg-[var(--surface-card)] px-6 py-3 sm:px-8"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          {renderStatusIcon()}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
              <span className="uppercase tracking-wider">Est. Battery Life</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex min-w-0 items-center gap-1 text-[var(--text-primary)]">
                {swatchHex && (
                  <span
                    className="inline-block h-2 w-2 shrink-0 rounded-full ring-1 ring-black/20 dark:ring-white/25"
                    style={{ backgroundColor: swatchHex }}
                    aria-hidden="true"
                  />
                )}
                <span className="truncate">{selectedVariant}</span>
              </span>
            </div>
            <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
              {estimate.summary}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          {hasAncToggle && (
            <button
              type="button"
              onClick={() => setAncEnabled((prev) => !prev)}
              aria-pressed={!ancEnabled}
              title="Toggle ANC mode to preview battery endurance"
              className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-control-muted)] px-2 py-1 text-[10px] font-mono font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap cursor-pointer"
            >
              {ancEnabled ? 'ANC On' : 'ANC Off'}
            </button>
          )}
          <div className="text-right">
            <span className="font-mono text-sm font-semibold text-[var(--text-primary)] tabular-nums">
              {displayedHours !== null
                ? `${displayedHours} hrs`
                : estimate.status === 'wired'
                  ? 'Unlimited'
                  : estimate.status === 'bus-powered'
                    ? 'USB-C'
                    : 'Passive'}
            </span>
          </div>
        </div>
      </div>

      {/* Segmented Power Meter & Fast-Charge Metadata */}
      <div className="mt-2 flex items-center gap-3">
        <div
          className="grid flex-1 grid-cols-10 gap-1"
          aria-hidden="true"
        >
          {Array.from({ length: TOTAL_SEGMENTS }).map((_, idx) => {
            const lit = idx < activeSegments;
            const segmentColor =
              estimate.status === 'battery'
                ? fillRatio >= 0.78
                  ? 'bg-emerald-500 dark:bg-emerald-400'
                  : 'bg-cyan-500 dark:bg-cyan-400'
                : estimate.status === 'wired' || estimate.status === 'bus-powered'
                  ? 'bg-cyan-500/60 dark:bg-cyan-400/60'
                  : 'bg-zinc-400/40 dark:bg-zinc-600/50';
            return (
              <span
                key={idx}
                className={`h-1.5 rounded-[2px] transition-colors duration-200 ${
                  lit ? segmentColor : 'bg-zinc-200 dark:bg-zinc-800'
                }`}
              />
            );
          })}
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
          {estimate.status === 'battery' && (
            <Zap className="h-3 w-3 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
          )}
          <span>{estimate.fastCharge}</span>
        </span>
      </div>
    </div>
  );
}
