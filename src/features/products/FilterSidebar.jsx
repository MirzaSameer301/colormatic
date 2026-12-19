import { Button, Input, Select } from '@/components/ui';
import { cn } from '@/utils/cn';

const PRICING_OPTIONS = [
  { value: 'all', label: 'All Pricing Types' },
  { value: 'fixed', label: 'Fixed Price (Instant Order)' },
  { value: 'quotation', label: 'Custom Quotation' },
];

const AVAILABILITY_OPTIONS = [
  { value: 'all', label: 'All Availability' },
  { value: 'in_stock', label: 'In Stock' },
  { value: 'made_to_order', label: 'Made to Order' },
  { value: 'out_of_stock', label: 'Out of Stock' },
];

export function FilterSidebar({
  categories = [],
  activeCategorySlug = '',
  pricingMode = 'all',
  availability = 'all',
  minPrice = '',
  maxPrice = '',
  hasActiveFilters = false,
  onSelectCategory,
  onChangePricing,
  onChangeAvailability,
  onChangeMinPrice,
  onChangeMaxPrice,
  onReset,
}) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">Categories</h3>
        <ul className="mt-3 space-y-1">
          <li>
            <button
              type="button"
              onClick={() => onSelectCategory('')}
              className={cn(
                'w-full rounded-control px-3 py-2 text-left text-sm transition-colors',
                !activeCategorySlug
                  ? 'bg-accent-soft font-semibold text-accent-hover'
                  : 'text-ink hover:bg-surface-muted'
              )}
            >
              All Categories
            </button>
          </li>
          {categories.map((cat) => (
            <li key={cat.id}>
              <button
                type="button"
                onClick={() => onSelectCategory(cat.slug)}
                className={cn(
                  'w-full rounded-control px-3 py-2 text-left text-sm transition-colors',
                  activeCategorySlug === cat.slug
                    ? 'bg-accent-soft font-semibold text-accent-hover'
                    : 'text-ink hover:bg-surface-muted'
                )}
              >
                {cat.name}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="border-t border-border pt-5">
        <Select
          label="Pricing Type"
          value={pricingMode}
          onChange={(e) => onChangePricing(e.target.value)}
          options={PRICING_OPTIONS}
        />
      </div>

      <div className="border-t border-border pt-5">
        <Select
          label="Availability"
          value={availability}
          onChange={(e) => onChangeAvailability(e.target.value)}
          options={AVAILABILITY_OPTIONS}
        />
      </div>

      <div className="border-t border-border pt-5">
        <p className="mb-2.5 text-sm font-medium text-ink">Unit Price Range (PKR)</p>
        <div className="grid grid-cols-2 gap-2.5">
          <Input
            type="number"
            min="0"
            placeholder="Min"
            aria-label="Minimum price in PKR"
            value={minPrice}
            onChange={(e) => onChangeMinPrice(e.target.value)}
          />
          <Input
            type="number"
            min="0"
            placeholder="Max"
            aria-label="Maximum price in PKR"
            value={maxPrice}
            onChange={(e) => onChangeMaxPrice(e.target.value)}
          />
        </div>
      </div>

      {hasActiveFilters && (
        <div className="border-t border-border pt-5">
          <Button variant="outline" size="sm" className="w-full" onClick={onReset}>
            Clear All Filters
          </Button>
        </div>
      )}
    </div>
  );
}
