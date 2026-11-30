import { ENGINEERING_HIGHLIGHTS } from '../data/catalog';

export default function EngineeringStrip() {
  return (
    <section
      id="engineering"
      className="border-y border-[var(--border-subtle)] bg-[var(--surface-subtle)] transition-colors duration-200"
    >
      <div className="mx-auto max-w-[1440px] px-6 py-10 lg:px-10 lg:py-12">
        <div className="grid grid-cols-2 gap-8 lg:grid-cols-4">
          {ENGINEERING_HIGHLIGHTS.map((stat, idx) => (
            <div
              key={stat.label}
              className={`flex flex-col gap-1.5 ${
                idx > 0 ? 'lg:border-l lg:border-[var(--border-subtle)] lg:pl-8' : ''
              }`}
            >
              <span className="font-display text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl tabular-nums">
                {stat.value}
              </span>
              <span className="text-xs font-medium text-[var(--text-secondary)] sm:text-sm">
                {stat.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
