import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { m } from 'framer-motion';
import {
  ArrowRight,
  Award,
  Clock,
  Layers,
  MessageCircle,
  PackageCheck,
  Palette,
  Printer,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { EmptyState, SeoHead, SectionShell } from '@/components/common';
import { Button, Card, GlassPanel, Skeleton } from '@/components/ui';
import { SITE_CONFIG } from '@/config/site';
import { CategoryCard } from '@/features/categories/CategoryCard';
import { ProductCard } from '@/features/products/ProductCard';
import { ROUTE_PATHS } from '@/routes/routePaths';
import { getActiveCategories } from '@/services/categoryService';
import { getHomeCollections } from '@/services/productService';
import { getBulkProductRatingSummaries } from '@/services/reviewService';
import { buildWhatsAppUrl } from '@/utils/whatsapp';

const HERO_HIGHLIGHTS = [
  { label: 'Custom Apparel', to: `${ROUTE_PATHS.PRODUCTS}?q=apparel` },
  { label: 'Personalized Mugs', to: `${ROUTE_PATHS.PRODUCTS}?q=mug` },
  { label: 'Wedding Cards', to: `${ROUTE_PATHS.PRODUCTS}?q=wedding` },
  { label: 'Gift Collections', to: `${ROUTE_PATHS.PRODUCTS}?q=gift` },
];

const PRINTING_SERVICES = [
  { icon: Printer, title: 'Digital Printing', description: 'Sharp short-run cards, flyers, certificates and stationery.' },
  { icon: Layers, title: 'Offset Production', description: 'Consistent bulk runs for catalogs, letterheads and corporate kits.' },
  { icon: Palette, title: 'Sublimation & Apparel', description: 'Durable mugs, cotton tees, totes and event giveaways.' },
  { icon: Sparkles, title: 'Large Format & Signage', description: 'Standees, banners, vinyl and 3D acrylic office signs.' },
];

const ORDER_STEPS = [
  { number: '1', title: 'Choose', description: 'Select a product or request a tailored quote.' },
  { number: '2', title: 'Upload artwork', description: 'Share your print-ready file securely.' },
  { number: '3', title: 'We print', description: 'Your order is checked and produced with care.' },
  { number: '4', title: 'Delivered', description: 'Packed securely and dispatched across Pakistan.' },
];

const BENEFITS = [
  { icon: ShieldCheck, title: 'Color-checked quality', description: 'Every batch is inspected for trim accuracy and ink fidelity.' },
  { icon: Clock, title: 'Predictable turnaround', description: 'Clear production timelines before you place an order.' },
  { icon: PackageCheck, title: 'Flexible quantities', description: 'From a single custom item to a bulk corporate run.' },
  { icon: Award, title: 'Direct print support', description: 'Get file and quotation guidance from our team.' },
];

const FINISHES = [
  { name: 'Matte', description: 'Flat, calm and low glare.', className: 'bg-surface-muted' },
  { name: 'Gloss', description: 'Bright and reflective.', className: 'foil-gloss-sheen bg-surface' },
  { name: 'Soft-touch', description: 'Velvety feel with a soft finish.', className: 'bg-surface shadow-[inset_0_0_22px_rgba(36,20,52,0.12)]' },
  { name: 'Foil', description: 'Metallic highlights that catch light.', className: 'finish-foil' },
  { name: 'Kraft', description: 'Natural, recycled and tactile.', className: 'finish-kraft' },
];

const reveal = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } },
};

export default function HomePage() {
  const navigate = useNavigate();
  const [heroSearch, setHeroSearch] = useState('');
  const [categories, setCategories] = useState([]);
  const [collections, setCollections] = useState({ featured: [], bestSellers: [], newArrivals: [] });
  const [loading, setLoading] = useState(true);
  const [homeError, setHomeError] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const [activeTab, setActiveTab] = useState('best_sellers');
  const [ratingSummaries, setRatingSummaries] = useState({});

  useEffect(() => {
    let active = true;
    async function loadHome() {
      const [catRes, colRes] = await Promise.all([getActiveCategories(), getHomeCollections()]);
      if (!active) return;
      setCategories(catRes.data || []);
      const nextCols = {
        featured: colRes.featured || [],
        bestSellers: colRes.bestSellers || [],
        newArrivals: colRes.newArrivals || [],
      };
      setCollections(nextCols);
      setHomeError(catRes.error || colRes.error || '');
      setLoading(false);

      const ids = [
        ...nextCols.featured,
        ...nextCols.bestSellers,
        ...nextCols.newArrivals,
      ].map((p) => p.id);
      if (ids.length > 0) {
        getBulkProductRatingSummaries(ids).then((map) => {
          if (active) setRatingSummaries(map);
        });
      }
    }
    loadHome();
    return () => { active = false; };
  }, [retryKey]);

  const submitSearch = (event) => {
    event.preventDefault();
    const q = heroSearch.trim();
    navigate(q ? `${ROUTE_PATHS.PRODUCTS}?q=${encodeURIComponent(q)}` : ROUTE_PATHS.PRODUCTS);
  };

  const tabProducts = activeTab === 'best_sellers' ? collections.bestSellers : collections.newArrivals;
  const siteOrigin = SITE_CONFIG.siteUrl;
  const orgJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_CONFIG.name,
    ...(siteOrigin ? { url: siteOrigin, logo: `${siteOrigin}/images/og-default.jpg` } : {}),
  };

  return (
    <>
      <SeoHead canonicalPath={ROUTE_PATHS.HOME} jsonLd={orgJsonLd} />
      <section className="relative overflow-hidden pb-12 pt-10 sm:pb-16 sm:pt-14 lg:pb-20 lg:pt-16">
        {/* Desktop seamless right-to-left blended image layer */}
        <m.div
          aria-hidden="true"
          initial={{ opacity: 0, scale: 1.03 }}
          animate={{ opacity: 0.94, scale: 1 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="hero-blend-y pointer-events-none absolute inset-y-0 right-0 hidden w-[68%] lg:block xl:w-[65%]"
        >
          <div className="hero-blend-x h-full w-full">
            <img
              src="/assets/aistudio/image_886d53ff.png"
              alt=""
              referrerPolicy="no-referrer"
              loading="eager"
              decoding="async"
              fetchPriority="high"
              className="h-full w-full object-cover object-right"
            />
          </div>
        </m.div>

        <div className="relative z-10 mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <m.div
            initial="hidden"
            animate="visible"
            variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.06 } } }}
            className="max-w-xl lg:max-w-[560px]"
          >
            <m.p variants={reveal} className="text-xs font-semibold uppercase tracking-[0.2em] text-plum">
              Your ideas, your style
            </m.p>
            <m.h1
              variants={reveal}
              className="mt-4 max-w-[18ch] text-balance font-heading text-[clamp(2.5rem,5vw,4.35rem)] font-extrabold leading-[0.98] tracking-[-0.03em] text-ink"
            >
              Make It Personal.{' '}
              <span className="block">
                Make It <span className="instrument-accent text-plum">ColorMatic.</span>
              </span>
            </m.h1>
            <m.p variants={reveal} className="mt-5 max-w-[42ch] text-base leading-[1.65] text-ink/80 sm:text-lg">
              From everyday essentials to unforgettable gifts, create something that feels uniquely yours.
            </m.p>
            <m.div
              variants={reveal}
              className="mt-6 grid grid-cols-2 gap-x-6 gap-y-2.5 border-y border-ink/15 py-4 sm:max-w-lg"
            >
              {HERO_HIGHLIGHTS.map((item) => (
                <Link
                  key={item.label}
                  to={item.to}
                  className="group inline-flex items-center justify-between gap-2 whitespace-nowrap text-sm font-semibold text-ink transition-colors hover:text-accent-hover"
                >
                  <span className="truncate">{item.label}</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden="true" />
                </Link>
              ))}
            </m.div>
            <m.form variants={reveal} onSubmit={submitSearch} className="mt-6 flex max-w-xl items-center rounded-full bg-surface p-1.5 shadow-subtle">
              <label htmlFor="hero-search" className="sr-only">Search printing products</label>
              <Search className="ml-3 h-5 w-5 shrink-0 text-ink" aria-hidden="true" />
              <input
                id="hero-search"
                type="search"
                value={heroSearch}
                onChange={(event) => setHeroSearch(event.target.value)}
                placeholder="Search apparel, mugs, wedding cards, gifts..."
                className="h-11 min-w-0 flex-1 rounded-2xl bg-transparent px-3 text-base text-ink placeholder:text-muted focus:outline-none"
              />
              <m.button
                type="submit"
                whileHover={{ rotate: 2 }}
                whileTap={{ scale: 0.96 }}
                aria-label="Search products"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink text-white transition-colors hover:bg-plum"
              >
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </m.button>
            </m.form>
            <m.div variants={reveal} className="mt-5 flex flex-wrap gap-3">
              <Link to={ROUTE_PATHS.PRODUCTS}><Button>Explore catalogue</Button></Link>
              <a href={buildWhatsAppUrl('Hello ColorMatic! I would like a custom printing quotation.')} target="_blank" rel="noopener noreferrer">
                <Button variant="secondary">Quick WhatsApp quote</Button>
              </a>
            </m.div>
          </m.div>
        </div>

        {/* Mobile / tablet borderless soft-fade image */}
        <m.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 0.94, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="hero-blend-mobile mt-6 aspect-[16/10] w-full overflow-hidden lg:hidden"
        >
          <img
            src="/assets/aistudio/image_886d53ff.png"
            alt="Custom printed pink hoodie, embroidered cap, personalized mug, scented candle, notebooks, and pastel gift boxes by ColorMatic"
            referrerPolicy="no-referrer"
            loading="eager"
            decoding="async"
            fetchPriority="high"
            className="h-full w-full object-cover object-center"
          />
        </m.div>
      </section>

      <div className="mx-auto max-w-[1280px] space-y-6 px-4 sm:px-6 lg:space-y-8 lg:px-8">
        {homeError && (
          <GlassPanel variant="light" className="p-6">
            <EmptyState title="Could not load catalogue" description="Please check your connection and try again." action={<Button onClick={() => setRetryKey((value) => value + 1)}>Retry</Button>} />
          </GlassPanel>
        )}

        <SectionShell eyebrow="Collections" title="Shop by" accentWord="category" viewAll={{ label: 'View all', to: ROUTE_PATHS.PRODUCTS }}>
          <div className="grid [grid-template-columns:repeat(auto-fill,minmax(260px,1fr))] gap-5">
            {loading
              ? [1, 2, 3, 4].map((n) => <Skeleton key={n} className="h-72 w-full rounded-[24px]" />)
              : categories.map((category) => <CategoryCard key={category.id} category={category} />)}
          </div>
        </SectionShell>

        <SectionShell eyebrow="Curated" title="Featured print" accentWord="essentials" viewAll={{ label: 'Browse catalogue', to: `${ROUTE_PATHS.PRODUCTS}?sort=featured` }}>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
            {loading
              ? [1, 2, 3, 4].map((n) => <Skeleton key={n} className="h-80 w-full rounded-[24px]" />)
              : collections.featured.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    ratingSummary={ratingSummaries[product.id] || null}
                  />
                ))}
          </div>
        </SectionShell>

        <SectionShell eyebrow="Trending now" title="Popular and" accentWord="new">
          <div className="flex flex-wrap rounded-full bg-surface/60 p-1" role="tablist" aria-label="Product highlights">
            {[{ id: 'best_sellers', label: 'Best Sellers' }, { id: 'new_arrivals', label: 'New Arrivals' }].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-11 rounded-full px-5 text-sm font-bold ${activeTab === tab.id ? 'bg-ink text-white' : 'text-ink'}`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
            {loading
              ? [1, 2, 3, 4].map((n) => <Skeleton key={n} className="h-80 w-full rounded-[24px]" />)
              : tabProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    ratingSummary={ratingSummaries[product.id] || null}
                  />
                ))}
          </div>
        </SectionShell>

        <SectionShell eyebrow="Stock library" title="Finishes" accentWord="& stocks">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
            {FINISHES.map((finish) => (
              <Card key={finish.name} padded={false} className="rounded-[24px] border-white/70 bg-surface/90 p-3">
                <div className={`aspect-[4/3] rounded-2xl ${finish.className}`} />
                <h3 className="mt-4 px-1 font-heading text-base font-bold">{finish.name}</h3>
                <p className="mt-1 px-1 pb-2 text-xs leading-relaxed text-muted">{finish.description}</p>
              </Card>
            ))}
          </div>
        </SectionShell>

        <SectionShell eyebrow="Capabilities" title="Full-spectrum" accentWord="printing" description="From short-run digital jobs to large-format production and finishing.">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PRINTING_SERVICES.map((service) => {
              const Icon = service.icon;
              return (
                <Card key={service.title} hover className="rounded-[24px] border-white/70 bg-surface/90">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-ink text-white"><Icon className="h-5 w-5" aria-hidden="true" /></span>
                  <h3 className="mt-5 font-heading text-xl font-bold">{service.title}</h3>
                  <p className="mt-2 text-sm leading-[1.6] text-muted">{service.description}</p>
                </Card>
              );
            })}
          </div>
        </SectionShell>

        <SectionShell variant="dark" eyebrow="How ordering works" title="From artwork to" accentWord="delivery">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
            {ORDER_STEPS.map((step, index) => (
              <div key={step.number} className="relative flex flex-col">
                <span className="flex h-16 items-end font-heading text-6xl font-extrabold leading-none text-cream">
                  {step.number}
                </span>
                <div className="mt-4 flex items-center gap-3">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full bg-accent ring-4 ring-white/15"
                    aria-hidden="true"
                  />
                  {index < ORDER_STEPS.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="hidden h-0 flex-1 border-t-2 border-dotted border-white/45 lg:-mr-2 lg:block"
                    />
                  )}
                </div>
                <h3 className="mt-4 font-heading text-xl font-bold text-white">{step.title}</h3>
                <p className="mt-2 text-sm leading-[1.6] text-white/80">{step.description}</p>
              </div>
            ))}
          </div>
        </SectionShell>

        <SectionShell eyebrow="Why ColorMatic" title="Built for brands that" accentWord="care">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {BENEFITS.map((benefit) => {
              const Icon = benefit.icon;
              return (
                <div key={benefit.title}>
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-ink text-white"><Icon className="h-5 w-5" aria-hidden="true" /></span>
                  <h3 className="mt-4 font-heading text-xl font-bold">{benefit.title}</h3>
                  <p className="mt-2 text-sm leading-[1.6] text-muted">{benefit.description}</p>
                </div>
              );
            })}
          </div>
        </SectionShell>

        <GlassPanel variant="dark" className="p-8 sm:p-10 lg:p-14">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-3xl">
              <h2 className="font-heading text-[clamp(2rem,4vw,3.5rem)] font-extrabold leading-[0.95] text-white">
                Need a <span className="instrument-accent">custom quote</span>?
              </h2>
              <p className="mt-4 max-w-2xl text-base leading-[1.6] text-white/80">Send dimensions, quantities and artwork guidance directly to our printing team.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a href={buildWhatsAppUrl('Hello ColorMatic! I need guidance on a custom print project.')} target="_blank" rel="noopener noreferrer">
                <Button>Message on WhatsApp</Button>
              </a>
              <Link to={`${ROUTE_PATHS.PRODUCTS}?pricing=quotation`}><Button variant="secondary">Custom quote products</Button></Link>
            </div>
          </div>
        </GlassPanel>
      </div>
    </>
  );
}
