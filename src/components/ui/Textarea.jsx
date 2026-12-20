import { forwardRef, useId } from 'react';
import { cn } from '@/utils/cn';

export const Textarea = forwardRef(function Textarea(
  { label, error, hint, id, rows = 4, className, wrapperClassName, required, ...props },
  ref
) {
  const generatedId = useId();
  const fieldId = id || generatedId;
  const errorId = `${fieldId}-error`;
  const hintId = `${fieldId}-hint`;

  return (
    <div className={cn('space-y-1.5', wrapperClassName)}>
      {label && (
        <label htmlFor={fieldId} className="block text-sm font-medium text-ink">
          {label}
          {required && <span className="ml-0.5 text-danger" aria-hidden="true">*</span>}
        </label>
      )}
      <textarea
        ref={ref}
        id={fieldId}
        rows={rows}
        required={required}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? errorId : hint ? hintId : undefined}
        className={cn(
          'w-full rounded-2xl border bg-white/75 backdrop-blur-sm px-4 py-3 text-base text-ink placeholder:text-muted transition-colors duration-150 resize-y',
          'hover:border-border-strong focus:border-accent-hover focus:bg-white/90 focus:outline-none',
          error ? 'border-danger focus:border-danger' : 'border-white/60',
          'disabled:cursor-not-allowed disabled:bg-white/40 disabled:text-muted',
          className
        )}
        {...props}
      />
      {error ? (
        <p id={errorId} className="text-xs font-medium text-danger" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
});
