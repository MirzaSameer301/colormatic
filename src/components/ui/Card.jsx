import { cn } from '@/utils/cn';

export function Card({ className, padded = true, hover = false, children, ...props }) {
  return (
    <div
      className={cn(
        'rounded-card border border-border bg-surface shadow-subtle',
        padded && 'p-5 sm:p-6',
        hover && 'transition-shadow duration-200 ease-smooth hover:shadow-card',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
