import { Link } from 'react-router-dom';
import { Award, Layers, ShieldCheck, Truck } from 'lucide-react';
import { SeoHead } from '@/components/common';
import { Badge, Button, Card, GlassPanel } from '@/components/ui';
import { ROUTE_PATHS } from '@/routes/routePaths';

const PILLARS = [
  {
    icon: Layers,
    title: 'Craft & Stock Selection',
    description:
      'From 350gsm cotton card to rigid greyboard packaging, every material is selected for crisp ink hold and tactile durability.',
  },
  {
    icon: ShieldCheck,
    title: 'Private Artwork Workflow',
    description:
      'Your brand files, wedding layouts, and corporate documents stay strictly private — never shared publicly.',
  },
  {
    icon: Award,
    title: 'Consistent Output',
    description:
      'Color-calibrated digital and offset presses ensure repeat runs match your brand palette.',
  },
  {
    icon: Truck,
    title: 'Pakistan-Wide Dispatch',
    description:
      'Secure protective packaging shipped reliably to Islamabad, Rawalpindi, Lahore, Karachi, and beyond.',
  },
];

export default function AboutPage() {
  return (
    <>
      <SeoHead
        title="About Us"
        description="Learn about ColorMatic — Pakistan's modern printing and custom branding platform."
        canonicalPath={ROUTE_PATHS.ABOUT}
      />

      <section className="container pt-8 sm:pt-12">
        <GlassPanel variant="light" className="p-6 sm:p-10 lg:p-12">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <Badge variant="accent">About ColorMatic</Badge>
              <h1 className="mt-4 font-heading text-3xl font-extrabold text-ink sm:text-5xl">
                Making professional printing effortless for modern Pakistan.
              </h1>
              <p className="mt-5 text-base leading-relaxed text-ink/80">
                ColorMatic combines traditional commercial press quality with a calm, transparent
                online ordering experience. Instead of endless back-and-forth calls for standard
                stationery, gifts, and signage, teams can configure exact specifications, upload
                artwork privately, and track every milestone from proofing to dispatch.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link to={ROUTE_PATHS.PRODUCTS}>
                  <Button>Explore Products</Button>
                </Link>
                <Link to={ROUTE_PATHS.CONTACT}>
                  <Button variant="outline">Get in Touch</Button>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <img
                src="/images/hero-print-studio.jpg"
                alt="ColorMatic studio print samples and color swatches"
                className="aspect-[16/10] w-full rounded-[20px] border border-white/50 object-cover shadow-card"
              />
            </div>
          </div>
        </GlassPanel>
      </section>

      <section className="container py-16 sm:py-20">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <Card key={pillar.title}>
                <div className="flex h-10 w-10 items-center justify-center rounded-control bg-accent-soft text-accent-hover">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 className="mt-4 font-heading text-base font-bold text-ink">{pillar.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">{pillar.description}</p>
              </Card>
            );
          })}
        </div>
      </section>
    </>
  );
}
