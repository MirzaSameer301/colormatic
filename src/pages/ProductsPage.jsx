import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal } from 'lucide-react';
import { EmptyState, SeoHead } from '@/components/common';
import { Button, Drawer, GlassPanel, Select, Skeleton } from '@/components/ui';
import { SITE_CONFIG } from '@/config/site';
import { FilterSidebar } from '@/features/products/FilterSidebar';
import { ProductCard } from '@/features/products/ProductCard';
import { useDebounce } from '@/hooks/useDebounce';
import { getCategoryPath, ROUTE_PATHS } from '@/routes/routePaths';
import { getActiveCategories } from '@/services/categoryService';
import { getProducts } from '@/services/productService';
import { getBulkProductRatingSummaries } from '@/services/reviewService';

const PAGE_SIZE = 9;

const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'newest', label: 'New Arrivals' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'name_asc', label: 'Name: A to Z' },
];

export default function ProductsPage() {
  const { slug: routeCategorySlug } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [catalogueError, setCatalogueError] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [ratingSummaries, setRatingSummaries] = useState({});

  const activeCategorySlug = routeCategorySlug || searchParams.get('category') || '';
  const initialQuery = searchParams.get('q') || '';
  const pricingMode = searchParams.get('pricing') || 'all';
  const availability = searchParams.get('availability') || 'all';
  const minPrice = searchParams.get('min') || '';
  const maxPrice = searchParams.get('max') || '';
  const sort = searchParams.get('sort') || 'featured';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const [searchInput, setSearchInput] = useState(initialQuery);
  const debouncedSearch = useDebounce(searchInput, 320);

  useEffect(() => {
    setSearchInput(initialQuery);
  }, [initialQuery]);

  // Sync debounced search into URL params
  useEffect(() => {
    const currentQ = searchParams.get('q') || '';
    if (debouncedSearch.trim() === currentQ) return;
    const next = new URLSearchParams(searchParams);
    if (debouncedSearch.trim()) next.set('q', debouncedSearch.trim());
    else next.delete('q');
    next.delete('page');
    setSearchParams(next, { replace: true });
  }, [debouncedSearch, searchParams, setSearchParams]);

  useEffect(() => {
    let active = true;
    getActiveCategories().then((res) => {
      if (!active) return;
      setCategories(res.data || []);
      if (res.error) setCatalogueError(res.error);
    }).catch((err) => {
      if (active) setCatalogueError(err?.message || 'Unable to load categories.');
    });
    return () => {
      active = false;
    };
  }, [retryKey]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setCatalogueError('');
    getProducts({
      categorySlug: activeCategorySlug,
      search: initialQuery,
      pricingMode,
      availability,
      minPrice,
      maxPrice,
      sort,
      page,
      pageSize: PAGE_SIZE,
    }).then((res) => {
      if (!active) return;
      const loadedItems = res.items || [];
      setProducts(loadedItems);
      setTotalCount(res.totalCount || 0);
      setCatalogueError(res.error || '');
      setLoading(false);
      if (loadedItems.length > 0) {
        getBulkProductRatingSummaries(loadedItems.map((p) => p.id)).then((map) => {
          if (active) setRatingSummaries(map);
        });
      } else {
        setRatingSummaries({});
      }
    });
    return () => {
      active = false;
    };
  }, [activeCategorySlug, initialQuery, pricingMode, availability, minPrice, maxPrice, sort, page, retryKey]);

  const activeCategory = useMemo(
    () => categories.find((c) => c.slug === activeCategorySlug) || null,
    [categories, activeCategorySlug]
  );

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all') next.delete(key);
    else next.set(key, value);
    if (key !== 'page') next.delete('page');
    setSearchParams(next, { replace: true });
  };

  const handleSelectCategory = (slug) => {
    setMobileFiltersOpen(false);
    const next = new URLSearchParams(searchParams);
    next.delete('category');
    next.delete('page');
    const qs = next.toString();
    if (!slug) {
      navigate(qs ? `${ROUTE_PATHS.PRODUCTS}?${qs}` : ROUTE_PATHS.PRODUCTS);
    } else {
      navigate(qs ? `${getCategoryPath(slug)}?${qs}` : getCategoryPath(slug));
    }
  };

  const handleReset = () => {
    setSearchInput('');
    setMobileFiltersOpen(false);
    navigate(ROUTE_PATHS.PRODUCTS);
  };

  const hasActiveFilters = Boolean(
    activeCategorySlug ||
      initialQuery ||
      pricingMode !== 'all' ||
      availability !== 'all' ||
      minPrice ||
      maxPrice
  );

  const pageTitle = activeCategory ? activeCategory.name : 'All Printing Products';
  const pageDescription =
    activeCategory?.description ||
    'Browse business stationery, custom packaging, apparel, signage, awards, and stamps across Pakistan.';
  const canonicalPath = activeCategory
    ? getCategoryPath(activeCategory.slug)
    : ROUTE_PATHS.PRODUCTS;

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_CONFIG.siteUrl },
      {
        '@type': 'ListItem',
        position: 2,
        name: pageTitle,
        item: `${SITE_CONFIG.siteUrl}${canonicalPath}`,
      },
    ],
  };

  const filterProps = {
    categories,
    activeCategorySlug,
    pricingMode,
    availability,
    minPrice,
    maxPrice,
    hasActiveFilters,
    onSelectCategory: handleSelectCategory,
    onChangePricing: (v) => updateParam('pricing', v),
    onChangeAvailability: (v) => updateParam('availability', v),
    onChangeMinPrice: (v) => updateParam('min', v),
    onChangeMaxPrice: (v) => updateParam('max', v),
    onReset: handleReset,
  };

  return (
    <>
      <SeoHead
        title={pageTitle}
        description={pageDescription}
        canonicalPath={canonicalPath}
        jsonLd={breadcrumbJsonLd}
      />

      <section className="container pt-8 sm:pt-12">
        <GlassPanel variant="light" className="p-6 sm:p-10">
          <nav aria-label="Breadcrumb" className="text-xs text-ink/75">
            <Link to={ROUTE_PATHS.HOME} className="hover:text-ink">
              Home
            </Link>
            <span className="mx-2">/</span>
            <span className="font-medium text-ink">{pageTitle}</span>
          </nav>
          <h1 className="mt-3 font-heading text-3xl font-extrabold text-ink sm:text-4xl">
            {pageTitle}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink/80 sm:text-base">
            {pageDescription}
          </p>
        </GlassPanel>
      </section>

      <section className="container py-8 sm:py-10">
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Desktop Left Filter Sidebar */}
          <aside className="hidden lg:col-span-3 lg:block">
            <div className="sticky top-24 rounded-card glass-solid p-5">
              <h2 className="mb-5 font-heading text-sm font-bold uppercase tracking-wider text-ink">
                Filters
              </h2>
              <FilterSidebar {...filterProps} />
            </div>
          </aside>

          {/* Product Grid Column */}
          <div className="lg:col-span-9">
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1 sm:max-w-md">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <label htmlFor="catalogue-search" className="sr-only">
                  Search catalogue
                </label>
                <input
                  id="catalogue-search"
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search by product name or SKU…"
                  className="h-11 w-full rounded-control border border-white/60 bg-white/75 backdrop-blur-sm pl-10 pr-4 text-sm text-ink placeholder:text-muted focus:border-accent-hover focus:bg-white/90 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2.5">
                <Button
                  variant="outline"
                  onClick={() => setMobileFiltersOpen(true)}
                  className="lg:hidden"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  Filters
                </Button>

                <div className="w-44 sm:w-48">
                  <Select
                    aria-label="Sort products"
                    value={sort}
                    onChange={(e) => updateParam('sort', e.target.value)}
                    options={SORT_OPTIONS}
                  />
                </div>
              </div>
            </div>

            <div id="products-results-grid" className="mb-4 flex scroll-mt-24 items-center justify-between text-xs text-muted">
              <p>
                {loading
                  ? 'Loading products…'
                  : `${totalCount} ${totalCount === 1 ? 'product' : 'products'} found`}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="font-semibold text-accent-hover hover:underline"
                >
                  Reset filters
                </button>
              )}
            </div>

            {catalogueError ? (
              <EmptyState
                icon={Search}
                title="Could not load products"
                description="Please check your connection and try again."
                action={<Button onClick={() => setRetryKey((value) => value + 1)}>Retry</Button>}
              />
            ) : loading ? (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div key={n} className="overflow-hidden rounded-card border border-border bg-surface">
                    <Skeleton className="aspect-[4/3] w-full rounded-none" />
                    <div className="space-y-2 p-4">
                      <Skeleton className="h-3 w-1/3" />
                      <Skeleton className="h-5 w-3/4" />
                      <Skeleton className="h-4 w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : products.length === 0 ? (
              <EmptyState
                icon={Search}
                title="No matching products"
                description="Try adjusting your search query, price range, or category filters."
                action={
                  <Button variant="outline" onClick={handleReset}>
                    Clear All Filters
                  </Button>
                }
              />
            ) : (
              <>
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {products.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      ratingSummary={ratingSummaries[product.id] || null}
                    />
                  ))}
                </div>

                {totalPages > 1 && (
                  <nav
                    aria-label="Pagination"
                    className="mt-10 flex items-center justify-center gap-2"
                  >
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page <= 1}
                      onClick={() => updateParam('page', String(page - 1))}
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Previous
                    </Button>
                    <span className="px-3 text-sm font-medium text-muted">
                      Page <strong className="text-ink">{page}</strong> of {totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page >= totalPages}
                      onClick={() => updateParam('page', String(page + 1))}
                    >
                      Next
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </nav>
                )}
              </>
            )}
          </div>
        </div>
      </section>

      <Drawer
        open={mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
        title="Filter Products"
        side="left"
      >
        <FilterSidebar {...filterProps} />
      </Drawer>
    </>
  );
}
