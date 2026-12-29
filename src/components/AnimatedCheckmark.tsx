import { motion, useReducedMotion } from 'motion/react';

interface AnimatedCheckmarkProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AnimatedCheckmarkProps['size']>, { box: string; icon: string }> = {
  sm: { box: 'w-5 h-5 border', icon: 'w-3 h-3' },
  md: { box: 'w-10 h-10 border-[1.5px]', icon: 'w-5 h-5' },
  lg: { box: 'w-16 h-16 border-2', icon: 'w-8 h-8' },
};

const BASE_EASE = [0.22, 1, 0.36, 1] as const;

export function AnimatedCheckmark({ size = 'md', className = '' }: AnimatedCheckmarkProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const dims = SIZE_CLASSES[size];

  return (
    <motion.div
      aria-hidden="true"
      initial={prefersReducedMotion ? false : { scale: 0.72, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.35, ease: BASE_EASE }}
      className={`rounded-full bg-[#1F513F] border-[#C9AA72] inline-flex items-center justify-center shrink-0 shadow-[0_0_0_4px_rgba(228,169,60,0.22)] ${dims.box} ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={dims.icon}
        stroke="#FFFDF8"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <motion.path
          d="M6 12.5l4.2 4.2L18.5 8.5"
          initial={prefersReducedMotion ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.36, delay: 0.12, ease: BASE_EASE }}
        />
      </svg>
    </motion.div>
  );
}
