import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, ShoppingBag } from 'lucide-react';
import { HEADPHONE_FINISHES, PRODUCTS } from '../data/catalog';
import { FinishId } from '../types';

interface MobileQuickBuyProps {
  finishId: FinishId;
  hasComparisonBar: boolean;
  hidden: boolean;
  onQuickBuy: (finishId: FinishId) => void;
}

export default function MobileQuickBuy({
  finishId,
  hasComparisonBar,
  hidden,
  onQuickBuy,
}: MobileQuickBuyProps) {
  const [pastHero, setPastHero] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const feedbackTimerRef = useRef<number | null>(null);
  const reducedMotion = !!useReducedMotion();

  const activeFinish = HEADPHONE_FINISHES[finishId];
  const flagshipProduct = PRODUCTS[0];

  useEffect(() => {
    const updateVisibility = () => {
      const heroEl = document.getElementById('showcase');
      if (!heroEl) {
        setPastHero(window.scrollY > 640);
        return;
      }
      const rect = heroEl.getBoundingClientRect();
      // Trigger once the bottom of the Hero section scrolls past the top navbar
      setPastHero(rect.bottom <= 72);
    };

    updateVisibility();
    window.addEventListener('scroll', updateVisibility, { passive: true });
    window.addEventListener('resize', updateVisibility, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateVisibility);
      window.removeEventListener('resize', updateVisibility);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  const handleClick = () => {
    onQuickBuy(finishId);
    setJustAdded(true);
    if (feedbackTimerRef.current) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setJustAdded(false);
    }, 1200);
  };

  const isVisible = pastHero && !hidden;

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 20 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          role="region"
          aria-label="Quick buy flagship product"
          className={`fixed inset-x-4 z-40 md:hidden ${
            hasComparisonBar ? 'bottom-[7.75rem]' : 'bottom-4'
          }`}
        >
          <div className="glass-panel glass-panel-blur flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 shadow-2xl">
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className="h-4 w-4 shrink-0 rounded-full border border-[var(--border-strong)]"
                style={{ backgroundColor: activeFinish.swatchHex }}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                  {flagshipProduct.name}
                </p>
                <p className="truncate font-mono text-[11px] tabular-nums text-[var(--text-secondary)]">
                  {activeFinish.name} · ${activeFinish.price}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClick}
              aria-label={`Quick Buy ${flagshipProduct.name} in ${activeFinish.name} for $${activeFinish.price}`}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[var(--cta-bg)] px-4 py-2 text-xs font-semibold text-[var(--cta-text)] transition-colors hover:bg-[var(--cta-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap cursor-pointer"
            >
              {justAdded ? (
                <>
                  <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Added</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Quick Buy</span>
                </>
              )}
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
