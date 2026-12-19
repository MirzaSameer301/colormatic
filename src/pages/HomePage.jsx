import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  FileCheck2,
  Layers,
  MessageCircle,
  PackageCheck,
  Palette,
  Printer,
  Search,
  ShieldCheck,
  Sparkles,
  Truck,
  UploadCloud,
} from 'lucide-react';
import { PreviewDataBanner, SeoHead } from '@/components/common';
import { Badge, Button, Card, Skeleton } from '@/components/ui';
import { SITE_CONFIG } from '@/config/site';
import { CategoryCard } from '@/features/categories/CategoryCard';
import { ProductCard } from '@/features/products/ProductCard';
import { ROUTE_PATHS } from '@/routes/routePaths';
import { getActiveCategories } from '@/services/categoryService';
import { getHomeCollections } from '@/services/productService';
import { buildWhatsAppUrl } from '@/utils/whatsapp';

const PRINTING_SERVICES = [
  {
    icon: Printer,
    title: 'Digital Printing',
    description:
      'Sharp short-run business cards, flyers, certificates, and stationery with fast turnaround.',
  },
  {
    icon: Layers,
    title: 'Offset Production',
    description:
      'Consistent Pantone-accurate bulk runs for catalogs, letterheads, packaging, and corporate kits.',
  },
  {
    icon: Palette,
    title: 'Sublimation & Apparel',
    description:
      'Durable full-color mugs, cotton tees, totes, and event giveaways built to last.',
  },
  {
    icon: Sparkles,
    title: 'Large Format & Signage',
    description:
      'Roll-up standees, panaflex banners, waterproof vinyl, and 3D acrylic office signs.',
  },
];

const ORDER_STEPS = [
  {
    step: '01',
    icon: Search,
    title: 'Choose Your Product',
    description:
      'Select fixed-price stationery and gifts or request a tailored quote for custom dimensions.',
  },
  {
    step: '02',
    icon: UploadCloud,
    title: 'Customize & Share Artwork',
    description:
      'Pick paper stock, finish, and quantity. Upload print-ready PDF, AI, PNG, or EPS files securely.',
  },
  {
    step: '03',
    icon: FileCheck2,
    title: 'Proof & Print Production',
    description:
      'Our studio verifies your file, shares approval when needed, and prints with strict QC checks.',
  },
  {
    step: '04',
    icon: Truck,
    title: 'Nationwide Delivery',
    description:
      'Carefully packed orders dispatched across Pakistan with Cash on Delivery or bank transfer.',
  },
];

const BENEFITS = [
  {
    icon: ShieldCheck,
    title: 'Color-Checked Quality',
    description: 'Every batch is inspected for trim accuracy, stock weight, and ink fidelity.',
  },
  {
    icon: Clock,
    title: 'Predictable Turnaround',
    description: 'Clear production timelines before you order, with proactive order status updates.',
  },
  {
    icon: PackageCheck,
    title: 'Flexible Quantities',
    description: 'Order a single custom mug or thousands of offset-printed corporate assets.',
  },
  {
    icon: Award,
    title: 'Dedicated Support',
    description: 'Real print specialists reachable directly on WhatsApp for file checks and quotes.',
  },
];

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] } },
};

export default function HomePage() {
  const navigate = useNavigate();
  const [heroSearch, setHeroSearch] = useState('');
  const [categories, setCategories] = useState([]);
  const [collections, setCollections] = useState({
    featured: [],
    bestSellers: [],
    newArrivals: [],
  });
  const [isPreview, setIsPreview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('best_sellers');

  useEffect(() => {
    let active = true;
    async function loadHome() {
      const [catRes, colRes] = await Promise.all([getActiveCategories(), getHomeCollections()]);
      if (!active) return;
      setCategories(catRes.data || []);
      setCollections({
        featured: colRes.featured || [],
        bestSellers: colRes.bestSellers || [],
        newArrivals: colRes.newArrivals || [],
      });
      setIsPreview(catRes.source === 'preview' || colRes.source === 'preview');
      setLoading(false);
    }
    loadHome();
    return () => {
      active = false;
    };
  }, []);

  const handleHeroSearch = (event) => {
    event.preventDefault();
    const q = heroSearch.trim();
    navigate(q ? `${ROUTE_PATHS.PRODUCTS}?q=${encodeURIComponent(q)}` : ROUTE_PATHS.PRODUCTS);
  };

  const orgJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_CONFIG.name,
    url: SITE_CONFIG.siteUrl,
    logo: `${SITE_CONFIG.siteUrl}/images/hero-print-studio.jpg`,
    address: { '@type': 'PostalAddress', addressLocality: 'Islamabad', addressCountry: 'PK' },
  };

  const tabProducts =
    activeTab === 'best_sellers' ? collections.bestSellers : collections.newArrivals;

  return (
    <>
      <SeoHead canonicalPath={ROUTE_PATHS.HOME} jsonLd={orgJsonLd} />
      <PreviewDataBanner show={!loading && isPreview} />

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-border bg-surface">
        <div className="container grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-12 lg:gap-12 lg:py-20">
          <motion.div
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            className="lg:col-span-6"
          >
            <Badge variant="accent">Pakistan’s Modern Print Studio</Badge>
            <h1 className="mt-5 font-heading text-4xl font-extrabold leading-[1.08] tracking-tight text-ink sm:text-5xl lg:text-[3.4rem]">
              Tactile print &amp; branding crafted to stand out.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
              Order business stationery, custom packaging, apparel, signage, and corporate gifts
              online — with transparent PKR pricing, private artwork uploads, and delivery across
              Pakistan.
            </p>

            <form
              onSubmit={handleHeroSearch}
              className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:items-center"
            >
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <label htmlFor="hero-search" className="sr-only">
                  Search printing products
                </label>
                <input
                  id="hero-search"
                  type="search"
                  value={heroSearch}
                  onChange={(e) => setHeroSearch(e.target.value)}
                  placeholder="Search business cards, boxes, mugs, standees…"
                  className="h-12 w-full rounded-control border border-border-strong bg-canvas pl-10 pr-4 text-sm text-ink placeholder:text-muted focus:border-accent-hover focus:outline-none"
                />
              </div>
              <Button type="submit" size="lg">
                Search
              </Button>
            </form>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link to={ROUTE_PATHS.PRODUCTS}>
                <Button variant="secondary">
                  Explore Catalogue
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <a
                href={buildWhatsAppUrl(
                  'Hello ColorMatic! I would like a custom printing quotation.'
                )}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button variant="outline">
                  <MessageCircle className="h-4 w-4 text-[#246A49]" />
                  Quick WhatsApp Quote
                </Button>
              </a>
            </div>

            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-muted">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                Cash on Delivery &amp; Bank Transfer
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                Nationwide Shipping
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                Private Artwork Handling
              </span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6"
          >
            <div className="relative overflow-hidden rounded-card border border-border bg-surface-muted shadow-card">
              <img
                src="/images/hero-print-studio.jpg"
                alt="Editorial flat-lay of matte business cards, stationery folder, kraft packaging box, and terracotta paper swatches"
                className="aspect-[16/10] w-full object-cover"
              />
            </div>
          </motion.div>
        </div>
      </section>

      {/* Shop by Category */}
      <section className="container py-16 sm:py-20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-accent-hover">
              Collections
            </p>
            <h2 className="mt-2 font-heading text-2xl font-extrabold text-ink sm:text-3xl">
              Shop by Category
            </h2>
          </div>
          <Link
            to={ROUTE_PATHS.PRODUCTS}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink transition-colors hover:text-accent-hover"
          >
            View all products
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {loading
            ? [1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="overflow-hidden rounded-card border border-border bg-surface">
                  <Skeleton className="aspect-[4/3] w-full rounded-none" />
                  <div className="space-y-2 p-5">
                    <Skeleton className="h-5 w-1/2" />
                    <Skeleton className="h-4 w-4/5" />
                  </div>
                </div>
              ))
            : categories.map((category) => (
                <CategoryCard key={category.id} category={category} />
              ))}
        </div>
      </section>

      {/* Featured Products */}
      <section className="border-y border-border bg-surface py-16 sm:py-20">
        <div className="container">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-accent-hover">
                Curated
              </p>
              <h2 className="mt-2 font-heading text-2xl font-extrabold text-ink sm:text-3xl">
                Featured Print Essentials
              </h2>
            </div>
            <Link
              to={`${ROUTE_PATHS.PRODUCTS}?sort=featured`}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:text-accent-hover"
            >
              Browse catalogue
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {loading
              ? [1, 2, 3, 4].map((n) => (
                  <div key={n} className="overflow-hidden rounded-card border border-border bg-canvas">
                    <Skeleton className="aspect-[4/3] w-full rounded-none" />
                    <div className="space-y-2 p-4">
                      <Skeleton className="h-3 w-1/3" />
                      <Skeleton className="h-5 w-3/4" />
                      <Skeleton className="h-4 w-1/2" />
                    </div>
                  </div>
                ))
              : collections.featured.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
          </div>
        </div>
      </section>

      {/* Best Sellers / New Arrivals Tabs */}
      <section className="container py-16 sm:py-20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-accent-hover">
              Trending Now
            </p>
            <h2 className="mt-2 font-heading text-2xl font-extrabold text-ink sm:text-3xl">
              Popular &amp; Newly Added
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Product highlights"
            className="inline-flex rounded-control border border-border bg-surface p-1"
          >
            {[
              { id: 'best_sellers', label: 'Best Sellers' },
              { id: 'new_arrivals', label: 'New Arrivals' },
            ].map((tab) => (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-[0.45rem] px-4 py-1.5 text-sm font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'bg-ink text-surface'
                    : 'text-muted hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {loading
            ? [1, 2, 3, 4].map((n) => <Skeleton key={n} className="h-80 w-full rounded-card" />)
            : tabProducts.map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
      </section>

      {/* Printing Services */}
      <section className="border-t border-border bg-surface py-16 sm:py-20">
        <div className="container">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-accent-hover">
              Capabilities
            </p>
            <h2 className="mt-2 font-heading text-2xl font-extrabold text-ink sm:text-3xl">
              Full-Spectrum Printing Services
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
              Whether you need 100 visiting cards tomorrow or a nationwide corporate campaign,
              ColorMatic matches your project to the right press and finish.
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PRINTING_SERVICES.map((service) => {
              const Icon = service.icon;
              return (
                <Card key={service.title} hover className="flex flex-col">
                  <div className="flex h-11 w-11 items-center justify-center rounded-control bg-accent-soft text-accent-hover">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-5 font-heading text-base font-bold text-ink">{service.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{service.description}</p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* How Ordering Works */}
      <section className="container py-16 sm:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-accent-hover">
            Simple Workflow
          </p>
          <h2 className="mt-2 font-heading text-2xl font-extrabold text-ink sm:text-3xl">
            How Ordering Works
          </h2>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {ORDER_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.step}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.2 }}
                variants={fadeUp}
                className="rounded-card border border-border bg-surface p-6"
              >
                <div className="flex items-center justify-between">
                  <span className="font-heading text-xs font-bold tracking-widest text-accent-hover">
                    STEP {item.step}
                  </span>
                  <Icon className="h-4 w-4 text-muted" aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-heading text-base font-bold text-ink">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{item.description}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Why Choose ColorMatic */}
      <section className="bg-ink py-16 text-surface sm:py-20">
        <div className="container">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-accent">
              Why ColorMatic
            </p>
            <h2 className="mt-2 font-heading text-2xl font-extrabold text-surface sm:text-3xl">
              Built for teams who care about how their brand feels in hand.
            </h2>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {BENEFITS.map((benefit) => {
              const Icon = benefit.icon;
              return (
                <div key={benefit.title} className="border-t border-surface/15 pt-5">
                  <Icon className="h-5 w-5 text-accent" aria-hidden="true" />
                  <h3 className="mt-4 font-heading text-base font-bold text-surface">{benefit.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-surface/75">{benefit.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* WhatsApp CTA */}
      <section className="container py-16 sm:py-20">
        <div className="flex flex-col items-start justify-between gap-6 rounded-card border border-border bg-surface p-8 shadow-subtle sm:p-10 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <h2 className="font-heading text-2xl font-extrabold text-ink sm:text-3xl">
              Need custom dimensions, bulk pricing, or file guidance?
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-muted sm:text-base">
              Talk directly with our printing team on WhatsApp or explore our quotation-based
              packaging and signage catalog.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a
              href={buildWhatsAppUrl(
                'Assalam-o-Alaikum ColorMatic! I need guidance on a bulk or custom print project.'
              )}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button size="lg">
                <MessageCircle className="h-4 w-4" />
                Message on WhatsApp
              </Button>
            </a>
            <Link to={`${ROUTE_PATHS.PRODUCTS}?pricing=quotation`}>
              <Button variant="outline" size="lg">
                Custom Quote Products
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
