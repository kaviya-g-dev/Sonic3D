import { CloudRain, Coffee, Volume2, VolumeX } from 'lucide-react';
import { AudioEnvironmentMode } from '../types';

interface AudioEnvironmentControlProps {
  mode: AudioEnvironmentMode;
  volume: number;
  onChangeMode: (mode: AudioEnvironmentMode) => void;
  onChangeVolume: (volume: number) => void;
}

const SOUND_OPTIONS: {
  id: AudioEnvironmentMode;
  label: string;
  shortNote: string;
  Icon: typeof VolumeX;
}[] = [
  {
    id: 'studio-silence',
    label: 'Studio Silence',
    shortNote: 'Muted anechoic floor',
    Icon: VolumeX,
  },
  {
    id: 'coffee-shop',
    label: 'Ambient Coffee Shop',
    shortNote: 'Warm room murmur',
    Icon: Coffee,
  },
  {
    id: 'rainy-day',
    label: 'Rainy Day',
    shortNote: 'Filtered studio rainfall',
    Icon: CloudRain,
  },
];

export default function AudioEnvironmentControl({
  mode,
  volume,
  onChangeMode,
  onChangeVolume,
}: AudioEnvironmentControlProps) {
  const isPlaying = mode !== 'studio-silence';
  const activeOption =
    SOUND_OPTIONS.find((opt) => opt.id === mode) ?? SOUND_OPTIONS[0];

  return (
    <section
      aria-labelledby="audio-env-heading"
      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 transition-colors"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Volume2
            className={`h-4 w-4 shrink-0 ${
              isPlaying
                ? 'text-cyan-600 dark:text-cyan-400'
                : 'text-[var(--text-secondary)]'
            }`}
            aria-hidden="true"
          />
          <h3
            id="audio-env-heading"
            className="font-display text-sm font-semibold text-[var(--text-primary)]"
          >
            Audio Environment
          </h3>
        </div>

        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--text-secondary)]">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isPlaying
                ? 'bg-emerald-500 dark:bg-emerald-400'
                : 'bg-zinc-400 dark:bg-zinc-600'
            }`}
            aria-hidden="true"
          />
          <span>{isPlaying ? activeOption.shortNote : 'Muted'}</span>
        </span>
      </div>

      <div
        role="group"
        aria-label="Select background soundscape"
        className="mt-3 flex flex-wrap gap-2"
      >
        {SOUND_OPTIONS.map((option) => {
          const active = mode === option.id;
          const Icon = option.Icon;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onChangeMode(option.id)}
              aria-pressed={active}
              className={`inline-flex flex-1 min-w-fit items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[var(--cta-bg)] text-[var(--cta-text)]'
                  : 'border border-[var(--border-subtle)] bg-[var(--surface-control-muted)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
              }`}
            >
              <Icon
                className={`h-3.5 w-3.5 shrink-0 ${
                  active ? '' : 'text-[var(--text-secondary)]'
                }`}
                aria-hidden="true"
              />
              <span>{option.label}</span>
            </button>
          );
        })}
      </div>

      {isPlaying && (
        <div className="mt-3 flex items-center gap-3 border-t border-[var(--border-subtle)] pt-3">
          <label
            htmlFor="audio-environment-volume"
            className="text-[11px] font-medium text-[var(--text-secondary)] whitespace-nowrap"
          >
            Ambience Level
          </label>
          <input
            id="audio-environment-volume"
            type="range"
            min={10}
            max={100}
            step={5}
            value={Math.round(volume * 100)}
            onChange={(e) => onChangeVolume(Number(e.target.value) / 100)}
            aria-label="Ambience volume percentage"
            className="h-1.5 flex-1 cursor-pointer accent-cyan-500"
          />
          <span className="w-9 text-right font-mono text-[11px] text-[var(--text-primary)] tabular-nums">
            {Math.round(volume * 100)}%
          </span>
        </div>
      )}
    </section>
  );
}
