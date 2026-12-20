import { cn } from '@/utils/cn';

export function HalftoneOverlay({ className }) {
  return (
    <div
      aria-hidden="true"
      className={cn('halftone pointer-events-none absolute inset-0 opacity-[0.12]', className)}
    />
  );
}
