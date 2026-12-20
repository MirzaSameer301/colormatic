import { useEffect, useRef, useState } from 'react';
import { m } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ROUTE_PATHS, getCategoryPath } from '@/routes/routePaths';
import { useMotionPreference } from '@/lib/motion';

function MugIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 80 80" fill="none" className="h-12 w-12 text-ink">
      <path d="M20 20h38v38H20zM58 29h7c9 0 9 20 0 20h-7M27 65h24" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

function ToteIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 80 80" fill="none" className="h-12 w-12 text-ink">
      <path d="M22 30h36l5 36H17zM29 31v-8c0-10 22-10 22 0v8" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

function StickerIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 80 80" fill="none" className="h-10 w-10 text-ink">
      <circle cx="25" cy="28" r="12" stroke="currentColor" strokeWidth="2" />
      <rect x="43" y="16" width="24" height="24" rx="5" stroke="currentColor" strokeWidth="2" />
      <path d="M18 49h44v14H18z" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

function BannerIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 80 80" fill="none" className="h-12 w-12 text-ink">
      <rect x="22" y="10" width="36" height="51" rx="2" stroke="currentColor" strokeWidth="2" />
      <path d="M30 61v10M50 61v10M18 71h44" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

const TILE_META = [
  {
    key: 'stationery',
    span: 'col-start-1 col-span-2 row-start-1 row-span-2',
    shape: 'rounded-[2.5rem_2.5rem_2.5rem_0.5rem]',
    surface: 'bg-surface',
    type: 'photo',
    src: '/images/cat-stationery.jpg',
    alt: 'Business stationery and printed cards',
    label: 'Business cards',
  },
  {
    key: 'mug',
    span: 'col-start-3 row-start-1',
    shape: 'rounded-full',
    surface: 'bg-cream',
    type: 'icon',
    icon: <MugIcon />,
    label: 'Apparel & gifts',
  },
  {
    key: 'project',
    span: 'col-start-4 row-start-1 row-span-2',
    shape: 'rounded-full',
    surface: 'bg-ink',
    type: 'project',
    label: 'Start a project',
  },
  {
    key: 'plum',
    span: 'col-start-3 row-start-2',
    shape: '[border-radius:100%_0_100%_0]',
    surface: 'bg-plum',
    type: 'dots',
    label: 'Custom print',
  },
  {
    key: 'tote',
    span: 'col-start-1 row-start-3',
    shape: 'rounded-full',
    surface: 'bg-sun',
    type: 'icon',
    icon: <ToteIcon />,
    label: 'Tote bags',
  },
  {
    key: 'stickers',
    span: 'col-start-2 col-span-2 row-start-3',
    shape: 'rounded-full',
    surface: 'bg-surface',
    type: 'sticker',
    label: 'Stickers & labels',
  },
  {
    key: 'apparel',
    span: 'col-start-4 row-start-3 row-span-2',
    shape: 'rounded-full',
    surface: 'bg-surface',
    type: 'photo',
    src: '/images/cat-apparel.jpg',
    alt: 'Custom printed apparel',
    label: 'Apparel',
  },
  {
    key: 'packaging',
    span: 'col-start-1 col-span-2 row-start-4',
    shape: 'rounded-full',
    surface: 'bg-ink',
    type: 'packaging',
    label: 'Packaging',
  },
  {
    key: 'banner',
    span: 'col-start-3 row-start-4',
    shape: '[border-radius:0_100%_0_100%]',
    surface: 'bg-cream',
    type: 'icon',
    icon: <BannerIcon />,
    label: 'Signage',
  },
];

export function HeroMosaic() {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  const { prefersReducedMotion } = useMotionPreference();

  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.15 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <m.div
      ref={ref}
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren: 0.06 } },
      }}
      className="grid aspect-square w-full max-w-[560px] grid-cols-4 grid-rows-4 gap-3 justify-self-end"
    >
      {TILE_META.map((tile, index) => {
        const slug =
          tile.key === 'stationery' ? 'business-stationery'
            : tile.key === 'mug' ? 'apparel-gifts'
              : tile.key === 'stickers' || tile.key === 'packaging' ? 'packaging-labels'
                : tile.key === 'apparel' ? 'apparel-gifts'
                  : tile.key === 'tote' ? 'apparel-gifts'
                    : tile.key === 'banner' ? 'signage-large-format'
                      : null;
        const href = tile.type === 'project' ? ROUTE_PATHS.PRODUCTS : slug ? getCategoryPath(slug) : ROUTE_PATHS.PRODUCTS;

        return (
          <m.div
            key={tile.key}
            variants={{
              hidden: { opacity: 0, scale: 0.82, y: 16 },
              visible: {
                opacity: 1,
                scale: 1,
                y: prefersReducedMotion || !inView ? 0 : [0, -4, 0],
                transition: {
                  opacity: { duration: 0.28 },
                  scale: { type: 'spring', stiffness: 260, damping: 18 },
                  y: prefersReducedMotion ? { duration: 0 } : { duration: 10 + (index % 4), repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' },
                },
              },
            }}
            whileHover={prefersReducedMotion ? undefined : { y: -4, rotate: index % 2 ? 2 : -2 }}
            className={`group relative overflow-hidden ${tile.span} ${tile.shape} ${tile.surface}`}
          >
            <Link to={href} aria-label={tile.label} className="absolute inset-0 flex items-center justify-center">
              {tile.type === 'photo' && (
                <img src={tile.src} alt={tile.alt} loading={tile.key === 'stationery' ? 'eager' : 'lazy'} className="h-full w-full object-cover" />
              )}
              {tile.type === 'icon' && tile.icon}
              {tile.type === 'project' && (
                <span className="flex h-full w-full flex-col items-center justify-center px-3 text-center text-cream">
                  <span className="font-heading text-sm font-extrabold leading-[0.95] sm:text-base">Start a<br />project</span>
                  <ArrowUpRight className="mt-3 h-5 w-5" aria-hidden="true" />
                </span>
              )}
              {tile.type === 'dots' && <span aria-hidden="true" className="h-16 w-16 rounded-full opacity-50 bg-[radial-gradient(circle,var(--color-accent)_2px,transparent_2.5px)] bg-[size:8px_8px]" />}
              {tile.type === 'sticker' && (
                <span className="flex items-center gap-2 px-4 text-ink">
                  <StickerIcon />
                  <span className="hidden font-heading text-sm font-extrabold sm:block">Stickers &amp; labels</span>
                </span>
              )}
              {tile.type === 'packaging' && (
                <span className="relative h-full w-full overflow-hidden px-4">
                  <span aria-hidden="true" className="absolute inset-0 opacity-35 bg-[radial-gradient(circle,var(--color-accent)_1px,transparent_1.5px)] bg-[size:8px_8px]" />
                  <span className="relative flex h-full items-center text-sm font-heading font-extrabold text-cream">Packaging</span>
                </span>
              )}
              <span className="absolute inset-x-2 bottom-2 translate-y-3 rounded-full bg-surface/95 px-2 py-1 text-center text-[11px] font-bold text-ink opacity-0 transition-[transform,opacity] duration-200 group-hover:translate-y-0 group-hover:opacity-100">
                {tile.label}
              </span>
            </Link>
          </m.div>
        );
      })}
    </m.div>
  );
}
