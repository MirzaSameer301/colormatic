import { useState } from 'react';
import { Star } from 'lucide-react';
import { RATING_LABELS } from '@/lib/reviewValidation';
import { cn } from '@/utils/cn';

const SIZE_MAP = {
  xs: 'h-3.5 w-3.5',
  sm: 'h-4 w-4',
  md: 'h-5 w-5',
  lg: 'h-7 w-7',
};

export function StarRating({
  value = 0,
  size = 'sm',
  className,
  label,
}) {
  const safeValue = Math.max(0, Math.min(5, Number(value) || 0));
  const iconClass = SIZE_MAP[size] || SIZE_MAP.sm;

  return (
    <span
      className={cn('inline-flex items-center gap-0.5', className)}
      role="img"
      aria-label={label || `${safeValue.toFixed(1)} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const fillPercent = Math.max(0, Math.min(100, (safeValue - (star - 1)) * 100));
        return (
          <span key={star} className={cn('relative inline-block shrink-0', iconClass)}>
            <Star
              className={cn(iconClass, 'text-ink/20')}
              strokeWidth={1.75}
              aria-hidden="true"
            />
            {fillPercent > 0 && (
              <span
                className="pointer-events-none absolute inset-y-0 left-0 overflow-hidden"
                style={{ width: `${fillPercent}%` }}
              >
                <Star
                  className={cn(iconClass, 'fill-[#c98a1c] text-[#c98a1c]')}
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}

export function StarRatingInput({
  value = 0,
  onChange,
  error,
  id,
}) {
  const [hovered, setHovered] = useState(0);
  const displayValue = hovered || value;

  const handleKeyDown = (event, star) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      event.preventDefault();
      onChange?.(Math.min(5, star + 1));
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      event.preventDefault();
      onChange?.(Math.max(1, star - 1));
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-3">
        <div
          id={id}
          role="radiogroup"
          aria-label="Star rating"
          className="inline-flex items-center gap-1"
          onMouseLeave={() => setHovered(0)}
        >
          {[1, 2, 3, 4, 5].map((star) => {
            const active = star <= displayValue;
            return (
              <button
                key={star}
                type="button"
                role="radio"
                aria-checked={value === star}
                aria-label={`${star} star${star === 1 ? '' : 's'} — ${RATING_LABELS[star]}`}
                onMouseEnter={() => setHovered(star)}
                onClick={() => onChange?.(star)}
                onKeyDown={(e) => handleKeyDown(e, star)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl transition-transform duration-150 hover:scale-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink"
              >
                <Star
                  className={cn(
                    'h-7 w-7 transition-colors duration-150',
                    active ? 'fill-[#c98a1c] text-[#c98a1c]' : 'text-ink/25'
                  )}
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>

        <span className="text-sm font-medium text-ink">
          {displayValue > 0 ? (
            <>
              <span className="tabular-nums font-semibold">{displayValue}/5</span>
              <span className="mx-1.5 text-muted" aria-hidden="true">·</span>
              <span className="text-muted">{RATING_LABELS[displayValue]}</span>
            </>
          ) : (
            <span className="text-muted">Tap a star to rate</span>
          )}
        </span>
      </div>

      {error && (
        <p className="text-xs font-medium text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
