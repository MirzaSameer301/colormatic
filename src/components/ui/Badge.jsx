import { cn } from '@/utils/cn';

const VARIANT_CLASSES = {
  neutral: 'bg-surface-muted text-ink border-border',
  accent: 'bg-accent-soft text-accent-hover border-accent/20',
  success: 'bg-success-soft text-success border-success/20',
  warning: 'bg-warning-soft text-warning border-warning/20',
  danger: 'bg-danger-soft text-danger border-danger/20',
  solid: 'bg-ink text-surface border-ink',
};

export function Badge({ variant = 'neutral', className, children, ...props }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium leading-5',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.neutral,
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
