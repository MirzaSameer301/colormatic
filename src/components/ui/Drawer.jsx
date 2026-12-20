import { useEffect } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '@/utils/cn';

export function Drawer({ open, onClose, title, side = 'right', variant = 'light', className, children }) {
  useEffect(() => {
    if (!open) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose?.();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  const isLeft = side === 'left';

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label={title || 'Drawer'}
        >
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]"
            onClick={onClose}
            aria-hidden="true"
          />
          <m.aside
            initial={{ x: isLeft ? '-100%' : '100%' }}
            animate={{ x: 0 }}
            exit={{ x: isLeft ? '-100%' : '100%' }}
            transition={{ type: 'spring', stiffness: 330, damping: 30, mass: 0.72 }}
            className={cn(
              'relative z-10 flex h-full w-full max-w-sm flex-col shadow-elevated',
              variant === 'dark' ? 'glass-dark text-cream' : 'glass-solid text-ink',
              isLeft ? 'mr-auto border-r border-border' : 'ml-auto border-l border-border',
              className
            )}
          >
            <div className={cn('flex items-center justify-between border-b px-5 py-4', variant === 'dark' ? 'border-white/15' : 'border-border')}>
              <h2 className={cn('font-heading text-base font-semibold', variant === 'dark' ? 'text-white' : 'text-ink')}>{title}</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close panel"
                className={cn(
                  'rounded-control p-1.5 transition-colors',
                  variant === 'dark'
                    ? 'text-white/80 hover:bg-white/15 hover:text-white'
                    : 'text-muted hover:bg-surface-muted hover:text-ink'
                )}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{children}</div>
          </m.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
