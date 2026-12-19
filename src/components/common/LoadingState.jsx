import { Loader2 } from 'lucide-react';
import { cn } from '@/utils/cn';

export function LoadingState({ label = 'Loading…', fullScreen = false, className }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'flex flex-col items-center justify-center gap-3 text-muted',
        fullScreen ? 'min-h-[60vh]' : 'py-16',
        className
      )}
    >
      <Loader2 className="h-6 w-6 animate-spin text-accent" aria-hidden="true" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}
