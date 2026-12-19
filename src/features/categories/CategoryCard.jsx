import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { getCategoryPath } from '@/routes/routePaths';
import { resolveCatalogImageUrl } from '@/services/storageService';

export function CategoryCard({ category }) {
  const imageUrl = resolveCatalogImageUrl(category.image_path);

  return (
    <Link
      to={getCategoryPath(category.slug)}
      className="group flex flex-col overflow-hidden rounded-card border border-border bg-surface transition-all duration-300 ease-smooth hover:-translate-y-0.5 hover:border-border-strong hover:shadow-card"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-surface-muted">
        <img
          src={imageUrl}
          alt={category.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 ease-smooth group-hover:scale-[1.04]"
        />
      </div>
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-heading text-base font-bold text-ink group-hover:text-accent-hover">
              {category.name}
            </h3>
            <ArrowUpRight
              className="mt-0.5 h-4 w-4 shrink-0 text-muted transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent-hover"
              aria-hidden="true"
            />
          </div>
          {category.description && (
            <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted">
              {category.description}
            </p>
          )}
        </div>
      </div>
    </Link>
  );
}
