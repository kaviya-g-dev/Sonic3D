import { useMemo, useState } from 'react';
import { Award, Package, Sparkles, TrendingUp } from 'lucide-react';
import { OrderConfirmation, ReferralRecord } from '../types';
import { formatMoney } from '../utils/pricing';

interface AccountActivityTabProps {
  orders: OrderConfirmation[];
  referrals: ReferralRecord[];
}

interface MonthlyPoint {
  month: string;
  pointsEarned: number;
  orderCount: number;
  orderSpend: number;
}

const BASE_MONTHLY_HISTORY: MonthlyPoint[] = [
  { month: 'Jun', pointsEarned: 180, orderCount: 1, orderSpend: 179 },
  { month: 'Jul', pointsEarned: 240, orderCount: 1, orderSpend: 229 },
  { month: 'Aug', pointsEarned: 399, orderCount: 1, orderSpend: 399 },
  { month: 'Sep', pointsEarned: 150, orderCount: 1, orderSpend: 158 },
  { month: 'Oct', pointsEarned: 429, orderCount: 2, orderSpend: 429 },
  { month: 'Nov', pointsEarned: 442, orderCount: 2, orderSpend: 442 },
];

const ARCHIVED_MILESTONES = [
  {
    id: 'hist-1',
    title: 'Order #VL-482190 · Valence One (Titanium Silver)',
    date: 'Oct 18',
    delta: '+429 pts',
    amount: '$429',
  },
  {
    id: 'hist-2',
    title: 'Order #VL-410822 · Desk Stand + Vault Case',
    date: 'Sep 09',
    delta: '+150 pts',
    amount: '$158',
  },
  {
    id: 'hist-3',
    title: 'Order #VL-319044 · Valence One (Matte Black)',
    date: 'Aug 12',
    delta: '+399 pts',
    amount: '$399',
  },
];

export default function AccountActivityTab({
  orders,
  referrals,
}: AccountActivityTabProps) {
  const [selectedLoyaltyIdx, setSelectedLoyaltyIdx] = useState<number>(
    BASE_MONTHLY_HISTORY.length - 1
  );
  const [selectedOrderIdx, setSelectedOrderIdx] = useState<number>(
    BASE_MONTHLY_HISTORY.length - 1
  );
  const [orderMetric, setOrderMetric] = useState<'count' | 'spend'>('spend');

  const joinedReferrals = useMemo(
    () => referrals.filter((r) => r.status === 'joined'),
    [referrals]
  );

  const sessionStats = useMemo(() => {
    const orderPoints = orders.reduce((acc, o) => acc + o.loyaltyPoints, 0);
    const referralPoints = joinedReferrals.reduce((acc, r) => acc + r.bonusPoints, 0);
    const spend = orders.reduce((acc, o) => acc + o.total, 0);
    return {
      count: orders.length,
      points: orderPoints + referralPoints,
      orderPoints,
      referralPoints,
      spend,
    };
  }, [joinedReferrals, orders]);

  const history = useMemo(() => {
    return BASE_MONTHLY_HISTORY.map((entry, idx) => {
      if (idx !== BASE_MONTHLY_HISTORY.length - 1) {
        return entry;
      }
      return {
        ...entry,
        pointsEarned: entry.pointsEarned + sessionStats.points,
        orderCount: entry.orderCount + sessionStats.count,
        orderSpend: Math.round(entry.orderSpend + sessionStats.spend),
      };
    });
  }, [sessionStats]);

  const cumulativePointsSeries = useMemo(() => {
    let running = 0;
    return history.map((item) => {
      running += item.pointsEarned;
      return {
        ...item,
        cumulativePoints: running,
      };
    });
  }, [history]);

  const totalPoints =
    cumulativePointsSeries[cumulativePointsSeries.length - 1]?.cumulativePoints ?? 0;
  const totalOrders = history.reduce((acc, m) => acc + m.orderCount, 0);
  const totalSpend = history.reduce((acc, m) => acc + m.orderSpend, 0);

  // Quarter-over-quarter growth calculation (Sep-Nov vs Jun-Aug)
  const q1Points = history.slice(0, 3).reduce((acc, m) => acc + m.pointsEarned, 0);
  const q2Points = history.slice(3, 6).reduce((acc, m) => acc + m.pointsEarned, 0);
  const pointsGrowthPct =
    q1Points > 0 ? Math.round(((q2Points - q1Points) / q1Points) * 100) : 0;

  const q1Orders = history.slice(0, 3).reduce((acc, m) => acc + m.orderCount, 0);
  const q2Orders = history.slice(3, 6).reduce((acc, m) => acc + m.orderCount, 0);
  const ordersGrowthPct =
    q1Orders > 0 ? Math.round(((q2Orders - q1Orders) / q1Orders) * 100) : 0;

  // Next loyalty tier milestone (2,500 pts for Reference Tier)
  const tierTarget = 2500;
  const tierProgressPct = Math.min(100, Math.round((totalPoints / tierTarget) * 100));

  // SVG Geometry for Loyalty Points Cumulative Area Chart
  const chartW = 320;
  const chartH = 112;
  const padX = 16;
  const padTop = 14;
  const padBottom = 10;
  const innerW = chartW - padX * 2;
  const innerH = chartH - padTop - padBottom;
  const maxCumPoints = Math.max(
    ...cumulativePointsSeries.map((d) => d.cumulativePoints),
    1000
  );

  const coords = cumulativePointsSeries.map((d, idx) => {
    const x =
      padX + (idx / Math.max(cumulativePointsSeries.length - 1, 1)) * innerW;
    const y = padTop + (1 - d.cumulativePoints / maxCumPoints) * innerH;
    return { x, y, ...d };
  });

  const linePath = coords
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(
    padTop + innerH
  ).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`;

  const activeLoyaltyPoint = coords[selectedLoyaltyIdx] ?? coords[coords.length - 1];
  const activeOrderPoint = history[selectedOrderIdx] ?? history[history.length - 1];
  const maxOrderMetricValue = Math.max(
    ...history.map((m) => (orderMetric === 'count' ? m.orderCount : m.orderSpend)),
    1
  );

  return (
    <div className="space-y-5">
      {/* KPI Overview Strip */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
              <Award className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
              Loyalty Total
            </span>
            <span className="font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
              {pointsGrowthPct >= 0 ? `+${pointsGrowthPct}%` : `${pointsGrowthPct}%`}
            </span>
          </div>
          <p className="mt-1.5 font-mono text-xl font-semibold text-[var(--text-primary)] tabular-nums">
            {totalPoints.toLocaleString()}{' '}
            <span className="text-xs font-normal text-[var(--text-secondary)]">pts</span>
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
            {sessionStats.points > 0
              ? `Includes +${sessionStats.points.toLocaleString()} this session`
              : 'Studio Gold member balance'}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
              <Package className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              Total Orders
            </span>
            <span className="font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
              {ordersGrowthPct >= 0 ? `+${ordersGrowthPct}%` : `${ordersGrowthPct}%`}
            </span>
          </div>
          <p className="mt-1.5 font-mono text-xl font-semibold text-[var(--text-primary)] tabular-nums">
            {totalOrders}{' '}
            <span className="text-xs font-normal text-[var(--text-secondary)]">
              · {formatMoney(totalSpend)}
            </span>
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
            {sessionStats.count > 0
              ? `${sessionStats.count} placed in current session`
              : '6-month cumulative order log'}
          </p>
        </div>
      </div>

      {/* Loyalty Points Historical Trend Chart */}
      <section
        aria-labelledby="loyalty-trend-heading"
        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3
              id="loyalty-trend-heading"
              className="font-display text-sm font-semibold text-[var(--text-primary)]"
            >
              Loyalty Points Trend
            </h3>
            <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
              Cumulative &amp; monthly earned points (Jun–Nov)
            </p>
          </div>
          <div className="text-right">
            <span className="font-mono text-xs font-semibold text-cyan-700 dark:text-cyan-300 tabular-nums">
              +{activeLoyaltyPoint.pointsEarned.toLocaleString()} pts
            </span>
            <p className="font-mono text-[10px] text-[var(--text-secondary)] tabular-nums">
              {activeLoyaltyPoint.month} · {activeLoyaltyPoint.cumulativePoints.toLocaleString()} total
            </p>
          </div>
        </div>

        <div className="mt-3">
          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="h-28 w-full overflow-visible"
            role="img"
            aria-label={`Loyalty points cumulative chart from June to November reaching ${totalPoints} points`}
          >
            <defs>
              <linearGradient id="valenceLoyaltyFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {/* Horizontal reference guides */}
            {[0.25, 0.5, 0.75, 1].map((ratio) => {
              const y = padTop + (1 - ratio) * innerH;
              return (
                <line
                  key={ratio}
                  x1={padX}
                  x2={chartW - padX}
                  y1={y}
                  y2={y}
                  stroke="currentColor"
                  strokeOpacity="0.1"
                  strokeDasharray="3 3"
                  className="text-[var(--text-secondary)]"
                />
              );
            })}

            <path d={areaPath} fill="url(#valenceLoyaltyFill)" />
            <path
              d={linePath}
              fill="none"
              stroke="#06b6d4"
              strokeWidth="2.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {coords.map((pt, idx) => {
              const isSelected = idx === selectedLoyaltyIdx;
              return (
                <g key={pt.month}>
                  {isSelected && (
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={7}
                      fill="#06b6d4"
                      fillOpacity="0.2"
                    />
                  )}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isSelected ? 4 : 3}
                    fill={isSelected ? '#22d3ee' : '#0891b2'}
                    stroke="var(--surface-card)"
                    strokeWidth="1.5"
                  />
                </g>
              );
            })}
          </svg>

          {/* Accessible Month Selector Row */}
          <div className="mt-1 grid grid-cols-6 gap-1">
            {coords.map((pt, idx) => {
              const active = idx === selectedLoyaltyIdx;
              return (
                <button
                  key={pt.month}
                  type="button"
                  onClick={() => setSelectedLoyaltyIdx(idx)}
                  onMouseEnter={() => setSelectedLoyaltyIdx(idx)}
                  aria-pressed={active}
                  aria-label={`${pt.month}: +${pt.pointsEarned} earned, ${pt.cumulativePoints} total points`}
                  className={`rounded-md py-1 font-mono text-[10px] tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer ${
                    active
                      ? 'bg-[var(--cta-bg)] font-semibold text-[var(--cta-text)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--surface-control-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {pt.month}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tier Progress Bar */}
        <div className="mt-3.5 border-t border-[var(--border-subtle)] pt-3">
          <div className="flex items-center justify-between text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-secondary)]">
              <Sparkles className="h-3 w-3 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
              Reference Tier Progress
            </span>
            <span className="font-mono text-[var(--text-primary)] tabular-nums">
              {totalPoints.toLocaleString()} / {tierTarget.toLocaleString()} pts ({tierProgressPct}%)
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
            <div
              className="h-full rounded-full bg-cyan-500 transition-all duration-300"
              style={{ width: `${tierProgressPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Past Order Growth Bar Chart */}
      <section
        aria-labelledby="order-growth-heading"
        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3
              id="order-growth-heading"
              className="flex items-center gap-1.5 font-display text-sm font-semibold text-[var(--text-primary)]"
            >
              <TrendingUp className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>Past Order Growth</span>
            </h3>
            <p className="mt-0.5 font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
              {activeOrderPoint.month}: {activeOrderPoint.orderCount}{' '}
              {activeOrderPoint.orderCount === 1 ? 'order' : 'orders'} ·{' '}
              {formatMoney(activeOrderPoint.orderSpend)}
            </p>
          </div>

          <div
            role="group"
            aria-label="Order growth metric"
            className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-control-muted)] p-0.5"
          >
            <button
              type="button"
              onClick={() => setOrderMetric('spend')}
              aria-pressed={orderMetric === 'spend'}
              className={`rounded-md px-2 py-1 text-[10px] font-medium transition-colors cursor-pointer ${
                orderMetric === 'spend'
                  ? 'bg-[var(--cta-bg)] text-[var(--cta-text)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Spend
            </button>
            <button
              type="button"
              onClick={() => setOrderMetric('count')}
              aria-pressed={orderMetric === 'count'}
              className={`rounded-md px-2 py-1 text-[10px] font-medium transition-colors cursor-pointer ${
                orderMetric === 'count'
                  ? 'bg-[var(--cta-bg)] text-[var(--cta-text)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Orders
            </button>
          </div>
        </div>

        <div className="mt-4 grid h-28 grid-cols-6 items-end gap-2">
          {history.map((item, idx) => {
            const val = orderMetric === 'count' ? item.orderCount : item.orderSpend;
            const heightPct = Math.max(14, Math.round((val / maxOrderMetricValue) * 100));
            const active = idx === selectedOrderIdx;
            return (
              <button
                key={item.month}
                type="button"
                onClick={() => setSelectedOrderIdx(idx)}
                onMouseEnter={() => setSelectedOrderIdx(idx)}
                aria-pressed={active}
                aria-label={`${item.month}: ${item.orderCount} orders, ${formatMoney(item.orderSpend)}`}
                className="group flex h-full flex-col items-center justify-end gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 rounded-md cursor-pointer"
              >
                <span className="font-mono text-[10px] text-[var(--text-secondary)] tabular-nums">
                  {orderMetric === 'count' ? item.orderCount : `$${item.orderSpend}`}
                </span>
                <div className="flex w-full flex-1 items-end">
                  <div
                    className={`w-full rounded-t-md transition-all duration-200 ${
                      active
                        ? 'bg-emerald-500 dark:bg-emerald-400'
                        : 'bg-cyan-600/35 group-hover:bg-cyan-600/55 dark:bg-cyan-400/30 dark:group-hover:bg-cyan-400/50'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <span
                  className={`font-mono text-[10px] ${
                    active
                      ? 'font-semibold text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  {item.month}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Chronological Activity Ledger */}
      <section aria-labelledby="activity-ledger-heading">
        <h3
          id="activity-ledger-heading"
          className="font-display text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
        >
          Recent Points &amp; Order Ledger
        </h3>

        <ul className="mt-2.5 divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)]">
          {orders.map((order) => (
            <li
              key={order.orderId}
              className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-[var(--text-primary)]">
                  Order {order.orderId} · {order.items.length}{' '}
                  {order.items.length === 1 ? 'item' : 'items'}
                </p>
                <p className="text-[11px] text-cyan-700 dark:text-cyan-300">
                  Live Session · {order.placedAt}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="font-mono font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                  +{order.loyaltyPoints.toLocaleString()} pts
                </p>
                <p className="font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
                  {formatMoney(order.total)}
                </p>
              </div>
            </li>
          ))}

          {joinedReferrals.map((ref) => (
            <li
              key={ref.id}
              className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-[var(--text-primary)]">
                  Referral Bonus · {ref.friendLabel}
                </p>
                <p className="text-[11px] text-cyan-700 dark:text-cyan-300">
                  Friend Signup · {ref.createdAt}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="font-mono font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                  +{ref.bonusPoints.toLocaleString()} pts
                </p>
                <p className="text-[11px] text-[var(--text-secondary)]">Referral</p>
              </div>
            </li>
          ))}

          {ARCHIVED_MILESTONES.map((entry) => (
            <li
              key={entry.id}
              className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-[var(--text-primary)]">
                  {entry.title}
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">{entry.date}, 2026</p>
              </div>
              <div className="text-right shrink-0">
                <p className="font-mono font-semibold text-cyan-700 dark:text-cyan-300 tabular-nums">
                  {entry.delta}
                </p>
                <p className="font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
                  {entry.amount}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
