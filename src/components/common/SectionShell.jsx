import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { GlassPanel } from '@/components/ui';
import { m } from 'framer-motion';

export function SectionShell({
  eyebrow,
  title,
  accentWord,
  description,
  viewAll,
  variant = 'light',
  className = '',
  children,
}) {
  return (
    <m.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    >
    <GlassPanel variant={variant} className={`p-6 sm:p-10 lg:p-14 ${className}`}>
      {(eyebrow || title || description || viewAll) && (
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div className="max-w-3xl">
            {eyebrow && (
              <p className={`flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.18em] ${variant === 'dark' ? 'text-white' : 'text-ink'}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${variant === 'dark' ? 'bg-white' : 'bg-ink'}`} aria-hidden="true" />
                {eyebrow}
              </p>
            )}
            {title && (
              <h2 className={`mt-3 font-heading text-[clamp(2rem,4vw,3.5rem)] font-extrabold leading-[0.95] tracking-[-0.03em] ${variant === 'dark' ? 'text-white' : 'text-ink'}`}>
                {title}{' '}
                {accentWord && <span className="instrument-accent">{accentWord}</span>}
              </h2>
            )}
            {description && (
              <p className={`mt-4 max-w-2xl text-base leading-[1.6] ${variant === 'dark' ? 'text-white/80' : 'text-muted'}`}>
                {description}
              </p>
            )}
          </div>
          {viewAll && (
            <Link
              to={viewAll.to}
              className={`inline-flex min-h-11 items-center gap-2 self-start rounded-full border px-4 py-2 text-sm font-bold ${variant === 'dark' ? 'border-white/25 text-white' : 'border-ink/20 text-ink'}`}
            >
              {viewAll.label}
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
        </div>
      )}
      <div className="mt-8">{children}</div>
    </GlassPanel>
    </m.div>
  );
}
