import { cn } from '@/utils/cn';

export function Card({ className, padded = true, hover = false, children, ...props }) {
  return (
    <div
      className={cn(
        'rounded-card glass-solid',
        padded && 'p-5 sm:p-6',
        hover && 'transition-[transform,box-shadow] duration-200 ease-smooth hover:-translate-y-0.5 hover:shadow-elevated',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
