import { COMPARE_MODELS } from '../data/catalog';

export default function CompareSection() {
  return (
    <section
      id="compare"
      className="border-t border-[var(--border-subtle)] bg-[var(--surface-section)] transition-colors duration-200"
    >
      <div className="mx-auto max-w-[1440px] px-6 py-20 lg:px-10">
        <div className="max-w-xl">
          <div className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
            Acoustic Matrix
          </div>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-4xl text-balance">
            Compare Reference Models
          </h2>
        </div>

        <div className="mt-10 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-xs uppercase tracking-wider text-[var(--text-secondary)]">
                <th className="py-4 pr-6 font-medium">Model</th>
                <th className="py-4 px-6 font-medium">Transducer</th>
                <th className="py-4 px-6 font-medium">Isolation</th>
                <th className="py-4 px-6 font-medium">Power & Link</th>
                <th className="py-4 px-6 font-medium">Mass</th>
                <th className="py-4 pl-6 text-right font-medium">Price</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
              {COMPARE_MODELS.map((model) => (
                <tr
                  key={model.name}
                  className="hover:bg-zinc-950/[0.025] dark:hover:bg-white/[0.02] transition-colors"
                >
                  <td className="py-5 pr-6">
                    <div className="font-display font-semibold text-[var(--text-primary)]">
                      {model.name}
                    </div>
                    <div className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      {model.role}
                    </div>
                  </td>
                  <td className="py-5 px-6 text-zinc-700 dark:text-zinc-300">{model.driver}</td>
                  <td className="py-5 px-6 text-zinc-700 dark:text-zinc-300">{model.anc}</td>
                  <td className="py-5 px-6 text-zinc-700 dark:text-zinc-300">{model.battery}</td>
                  <td className="py-5 px-6 font-mono text-zinc-700 dark:text-zinc-300 tabular-nums">
                    {model.weight}
                  </td>
                  <td className="py-5 pl-6 text-right font-mono font-medium text-[var(--text-primary)] tabular-nums">
                    {model.price}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
