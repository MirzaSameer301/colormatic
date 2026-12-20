import { m } from 'framer-motion';
import { drawPath, useMotionPreference } from '@/lib/motion';

export function BotanicalDivider({ className = '' }) {
  const { prefersReducedMotion } = useMotionPreference();
  return (
    <m.svg
      aria-hidden="true"
      viewBox="0 0 260 36"
      fill="none"
      className={`h-9 w-full text-orchid/45 ${className}`}
      initial={prefersReducedMotion ? 'visible' : 'hidden'}
      whileInView="visible"
      viewport={{ once: true, amount: 0.5 }}
    >
      <m.path variants={drawPath} d="M8 18H105M155 18H252" stroke="currentColor" strokeWidth="1" />
      <m.path variants={drawPath} d="M130 18C119 8 119 2 130 2C141 2 141 8 130 18Z" stroke="currentColor" strokeWidth="1" />
      <m.path variants={drawPath} d="M130 18C119 28 119 34 130 34C141 34 141 28 130 18Z" stroke="currentColor" strokeWidth="1" />
    </m.svg>
  );
}
