import { m } from 'framer-motion';
import { cn } from '@/utils/cn';
import { drawPath, useMotionPreference } from '@/lib/motion';

export function RegistrationFrame({ className }) {
  const { prefersReducedMotion } = useMotionPreference();
  return (
    <m.div
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-3', className)}
      initial={prefersReducedMotion ? 'visible' : 'hidden'}
      whileInView="visible"
      viewport={{ once: true, amount: 0.15 }}
    >
      {[
        'left-0 top-0 border-l border-t',
        'right-0 top-0 border-r border-t',
        'bottom-0 left-0 border-b border-l',
        'bottom-0 right-0 border-b border-r',
      ].map((position) => (
        <m.span
          key={position}
          variants={drawPath}
          className={cn('absolute h-5 w-5 border-foil', position)}
        />
      ))}
    </m.div>
  );
}
