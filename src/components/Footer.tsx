import NewsletterForm from './NewsletterForm';
import AudioEnvironmentControl from './AudioEnvironmentControl';
import { AudioEnvironmentMode } from '../types';

interface FooterProps {
  audioEnvironment: AudioEnvironmentMode;
  audioVolume: number;
  onChangeAudioEnvironment: (mode: AudioEnvironmentMode) => void;
  onChangeAudioVolume: (volume: number) => void;
  onNewsletterSubscribe?: (email: string) => void;
}

export default function Footer({
  audioEnvironment,
  audioVolume,
  onChangeAudioEnvironment,
  onChangeAudioVolume,
  onNewsletterSubscribe,
}: FooterProps) {
  return (
    <footer className="border-t border-[var(--border-subtle)] bg-[var(--surface-page)] transition-colors duration-200">
      <div className="mx-auto max-w-[1440px] px-6 pt-12 pb-24 md:py-12 lg:px-10">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          <div className="flex flex-col gap-1.5 lg:col-span-3">
            <span className="font-display text-base font-bold tracking-[0.2em] text-[var(--text-primary)]">
              VALENCE
            </span>
            <span className="text-xs leading-relaxed text-[var(--text-muted)]">
              Precision acoustic engineering · 2-year global studio warranty
            </span>
          </div>

          <div className="lg:col-span-5">
            <AudioEnvironmentControl
              mode={audioEnvironment}
              volume={audioVolume}
              onChangeMode={onChangeAudioEnvironment}
              onChangeVolume={onChangeAudioVolume}
            />
          </div>

          <div className="lg:col-span-4 lg:flex lg:justify-end">
            <NewsletterForm onSubscribeSuccess={onNewsletterSubscribe} />
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-4 border-t border-[var(--border-subtle)] pt-6 text-xs text-[var(--text-secondary)] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-6">
            <a href="#showcase" className="hover:text-[var(--text-primary)] transition-colors">
              3D Studio
            </a>
            <a href="#engineering" className="hover:text-[var(--text-primary)] transition-colors">
              Specifications
            </a>
            <a href="#collection" className="hover:text-[var(--text-primary)] transition-colors">
              Collection
            </a>
            <a href="#compare" className="hover:text-[var(--text-primary)] transition-colors">
              Compare
            </a>
          </div>
          <span className="text-[var(--text-muted)]">© 2026 Valence Audio</span>
        </div>
      </div>
    </footer>
  );
}
