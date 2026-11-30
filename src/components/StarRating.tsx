import { Star } from 'lucide-react';

interface StarRatingProps {
  rating: number;
  size?: 'sm' | 'md';
}

export default function StarRating({ rating, size = 'sm' }: StarRatingProps) {
  const iconSize = size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5';
  const clamped = Math.max(0, Math.min(5, rating));

  return (
    <div
      className="inline-flex items-center gap-0.5"
      role="img"
      aria-label={`Rated ${clamped.toFixed(1)} out of 5 stars`}
    >
      {[0, 1, 2, 3, 4].map((index) => {
        const fillRatio = Math.max(0, Math.min(1, clamped - index));
        return (
          <span key={index} className={`relative inline-block ${iconSize}`}>
            <Star
              className={`${iconSize} text-zinc-300 dark:text-zinc-700`}
              aria-hidden="true"
            />
            {fillRatio > 0 && (
              <span
                className="absolute inset-0 overflow-hidden"
                style={{ width: `${Math.round(fillRatio * 100)}%` }}
                aria-hidden="true"
              >
                <Star className={`${iconSize} fill-amber-500 text-amber-500 dark:fill-amber-400 dark:text-amber-400`} />
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
}
