import { SeoHead } from '@/components/common';
import { Badge } from '@/components/ui';

export default function LegalPage({ title, canonicalPath, updatedAt, sections }) {
  return (
    <>
      <SeoHead
        title={title}
        description={`${title} for ColorMatic custom printing platform in Pakistan.`}
        canonicalPath={canonicalPath}
      />

      <article className="container max-w-3xl py-14 sm:py-20">
        <Badge variant="neutral">Legal</Badge>
        <h1 className="mt-4 font-heading text-3xl font-extrabold text-ink sm:text-4xl">{title}</h1>
        <p className="mt-2 text-xs text-muted">Last updated: {updatedAt}</p>

        <div className="mt-10 space-y-8 rounded-card border border-border bg-surface p-6 sm:p-8">
          {sections.map((section) => (
            <section key={section.heading}>
              <h2 className="font-heading text-lg font-bold text-ink">{section.heading}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">{section.body}</p>
            </section>
          ))}
        </div>
      </article>
    </>
  );
}
