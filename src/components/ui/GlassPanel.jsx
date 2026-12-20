import { cn } from '@/utils/cn';

const VARIANTS = {
  light: 'glass-light text-ink',
  dark: 'glass-dark text-cream',
  solid: 'glass-solid text-ink',
};

export function GlassPanel({ variant = 'light', className, children, ...props }) {
  return (
    <div
      className={cn('rounded-[2rem]', VARIANTS[variant] || VARIANTS.light, className)}
      {...props}
    >
      {children}
    </div>
  );
}
