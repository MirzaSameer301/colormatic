import { forwardRef } from 'react';
import { ArrowRight, Loader2 } from 'lucide-react';
import { cn } from '@/utils/cn';

const VARIANT_CLASSES = {
  primary:
    'bg-ink text-white hover:bg-plum shadow-subtle disabled:bg-ink/40',
  secondary:
    'bg-ink text-white hover:bg-plum shadow-subtle disabled:bg-ink/40',
  outline:
    'bg-surface text-ink border border-border-strong hover:bg-white disabled:text-muted',
  ghost:
    'bg-transparent text-ink hover:bg-surface-muted disabled:text-muted',
  danger:
    'bg-danger text-white hover:bg-danger/90 disabled:bg-danger/50',
};

const SIZE_CLASSES = {
  sm: 'h-9 px-3.5 text-sm gap-1.5',
  md: 'h-11 px-5 text-sm gap-2',
  lg: 'h-12 px-6 text-base gap-2',
  icon: 'h-10 w-10 p-0',
};

export const Button = forwardRef(function Button(
  {
    type = 'button',
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled = false,
    className,
    children,
    ...props
  },
  ref
) {
  const isDisabled = disabled || loading;
  const isIcon = size === 'icon';

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      className={cn(
        'group inline-flex shrink-0 items-center justify-center rounded-full font-heading text-sm font-bold transition-[transform,background-color,color] duration-200 ease-smooth select-none whitespace-nowrap hover:-translate-y-0.5 disabled:cursor-not-allowed',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
        SIZE_CLASSES[size] || SIZE_CLASSES.md,
        className
      )}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
      {!loading && !isIcon && (
        <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
      )}
    </button>
  );
});
