import { m } from 'framer-motion';
import { cn } from '@/utils/cn';
import { drawPath, useMotionPreference } from '@/lib/motion';

export function BotanicalCorner({ className, flip = false }) {
  const { prefersReducedMotion } = useMotionPreference();

  return (
    <m.svg
      aria-hidden="true"
      viewBox="0 0 180 180"
      fill="none"
      className={cn(
        'pointer-events-none absolute h-36 w-36 text-orchid/35 sm:h-44 sm:w-44',
        flip && '-scale-x-100',
        className
      )}
      initial={prefersReducedMotion ? 'visible' : 'hidden'}
      animate="visible"
    >
      <m.path
        variants={drawPath}
        d="M18 162C35 128 54 116 74 86C91 61 108 43 156 28"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <m.path variants={drawPath} d="M72 88C52 79 43 64 43 48C62 49 76 61 72 88Z" stroke="currentColor" strokeWidth="1.5" />
      <m.path variants={drawPath} d="M96 61C87 43 93 28 105 18C117 31 116 48 96 61Z" stroke="currentColor" strokeWidth="1.5" />
      <m.path variants={drawPath} d="M115 49C123 34 139 29 151 32C148 46 137 57 115 49Z" stroke="currentColor" strokeWidth="1.5" />
      <m.path variants={drawPath} d="M53 112C35 107 25 96 20 82C39 79 51 91 53 112Z" stroke="currentColor" strokeWidth="1.5" />
    </m.svg>
  );
}
