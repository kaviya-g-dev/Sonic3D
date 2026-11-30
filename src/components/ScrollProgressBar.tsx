import { motion, useReducedMotion, useScroll, useSpring } from 'motion/react';

export default function ScrollProgressBar() {
  const reducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 280,
    damping: 34,
    restDelta: 0.001,
  });

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 inset-x-0 z-50 h-[2px] bg-zinc-950/[0.06] dark:bg-white/[0.04]"
    >
      <motion.div
        style={{ scaleX: reducedMotion ? scrollYProgress : smoothProgress }}
        className="h-full w-full origin-left bg-gradient-to-r from-cyan-600/80 via-cyan-500 to-cyan-600/90 dark:from-cyan-400/75 dark:via-cyan-300 dark:to-cyan-400/90"
      />
    </div>
  );
}
