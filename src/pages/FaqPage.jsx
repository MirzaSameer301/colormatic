import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { SeoHead } from '@/components/common';
import { Badge } from '@/components/ui';
import { ROUTE_PATHS } from '@/routes/routePaths';
import { cn } from '@/utils/cn';

const FAQ_ITEMS = [
  {
    q: 'How long does printing and delivery take across Pakistan?',
    a: 'Most standard stationery and gift orders ship within 3–5 business days after design approval. Large-format signage, rigid packaging, and bulk offset runs are confirmed with exact timelines in your quotation.',
  },
  {
    q: 'What artwork file formats do you accept?',
    a: 'We accept PDF, AI, EPS, high-resolution PNG, JPG, WebP, SVG, and ZIP archives up to 25 MB. Vector PDF/AI files with fonts outlined produce the sharpest results.',
  },
  {
    q: 'Are my uploaded designs kept private?',
    a: 'Yes. All customer artwork is stored in a private storage bucket accessible strictly to our authorized printing team for production.',
  },
  {
    q: 'Which payment methods are currently supported?',
    a: 'We support Cash on Delivery (COD) and Direct Bank Transfer. Online card payment gateways are not integrated at this stage.',
  },
  {
    q: 'Why do some products say "Request Quotation" instead of Add to Cart?',
    a: 'Custom rigid packaging, bill books, and 3D signage depend on exact dimensions, material specs, illumination, and quantity. Requesting a quotation ensures you receive accurate pricing before production.',
  },
];

export default function FaqPage() {
  const [openIndex, setOpenIndex] = useState(0);

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ_ITEMS.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  };

  return (
    <>
      <SeoHead
        title="FAQ"
        description="Answers to common questions about ColorMatic printing turnaround, artwork formats, privacy, and payments in Pakistan."
        canonicalPath={ROUTE_PATHS.FAQ}
        jsonLd={faqJsonLd}
      />

      <section className="container max-w-3xl py-14 sm:py-20">
        <Badge variant="accent">FAQ</Badge>
        <h1 className="mt-4 font-heading text-3xl font-extrabold text-ink sm:text-4xl">
          Frequently Asked Questions
        </h1>
        <p className="mt-3 text-base text-muted">
          Everything you need to know about ordering custom print products from ColorMatic.
        </p>

        <div className="mt-10 divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-heading text-base font-semibold text-ink transition-colors hover:bg-canvas sm:px-6"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={cn(
                      'h-4 w-4 shrink-0 text-muted transition-transform duration-200',
                      isOpen && 'rotate-180 text-accent-hover'
                    )}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 text-sm leading-relaxed text-muted sm:px-6">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
