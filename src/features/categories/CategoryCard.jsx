import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { getCategoryPath } from '@/routes/routePaths';
import { resolveCatalogImageUrl } from '@/services/storageService';

export function CategoryCard({ category }) {
  const imageUrl = resolveCatalogImageUrl(category.image_path);
  return (
    <Link
      to={getCategoryPath(category.slug)}
      className="group block rounded-[24px] border border-white/70 bg-surface/90 p-3 text-ink transition-transform duration-200 hover:-translate-y-1"
    >
      <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-surface-muted">
        <img src={imageUrl} alt={category.name} loading="lazy" decoding="async" referrerPolicy="no-referrer" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]" />
      </div>
      <div className="flex items-start justify-between gap-3 px-1 pb-2 pt-4">
        <div>
          <h3 className="font-heading text-lg font-bold">{category.name}</h3>
          {category.description && <p className="mt-1 line-clamp-2 text-sm leading-[1.6] text-muted">{category.description}</p>}
        </div>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink text-cream">
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}
