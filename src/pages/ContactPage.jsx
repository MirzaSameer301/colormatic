import { Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { SeoHead } from '@/components/common';
import { Badge, Button, Card } from '@/components/ui';
import { SITE_CONFIG } from '@/config/site';
import { ROUTE_PATHS } from '@/routes/routePaths';
import { buildWhatsAppUrl } from '@/utils/whatsapp';

export default function ContactPage() {
  return (
    <>
      <SeoHead
        title="Contact Us"
        description="Reach the ColorMatic printing studio in Pakistan via WhatsApp, phone, or email for custom orders and support."
        canonicalPath={ROUTE_PATHS.CONTACT}
      />

      <section className="container py-14 sm:py-20">
        <div className="max-w-2xl">
          <Badge variant="accent">Contact</Badge>
          <h1 className="mt-4 font-heading text-3xl font-extrabold text-ink sm:text-4xl">
            Let’s print something remarkable.
          </h1>
          <p className="mt-3 text-base leading-relaxed text-muted">
            Have a question about paper stocks, artwork sizing, bulk corporate runs, or delivery
            timelines? Connect directly with our team.
          </p>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          <Card className="space-y-5 lg:col-span-2">
            <h2 className="font-heading text-lg font-bold text-ink">Studio Details</h2>
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-ink">Location</p>
                  <p className="mt-0.5 text-sm text-muted">{SITE_CONFIG.city}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-ink">Studio Hours</p>
                  <p className="mt-0.5 text-sm text-muted">Mon – Sat, 10:00 AM – 7:00 PM PKT</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-ink">Phone</p>
                  <p className="mt-0.5 text-sm text-muted">{SITE_CONFIG.phoneDisplay}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-ink">Email</p>
                  <a
                    href={`mailto:${SITE_CONFIG.email}`}
                    className="mt-0.5 block text-sm text-muted hover:text-ink"
                  >
                    {SITE_CONFIG.email}
                  </a>
                </div>
              </div>
            </div>
            <p className="rounded-control border border-border bg-canvas px-4 py-3 text-xs text-muted">
              Note: Contact phone, email, and WhatsApp values can be updated centrally via
              environment config and Admin Site Settings in later phases.
            </p>
          </Card>

          <Card className="flex flex-col justify-between bg-ink text-surface">
            <div>
              <MessageCircle className="h-8 w-8 text-accent" aria-hidden="true" />
              <h2 className="mt-4 font-heading text-xl font-bold text-surface">
                Fastest response on WhatsApp
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-surface/75">
                Share your product name, dimensions, and quantity for quick artwork guidance or a
                custom quotation.
              </p>
            </div>
            <a
              href={buildWhatsAppUrl('Assalam-o-Alaikum ColorMatic! I have a question about printing.')}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6"
            >
              <Button className="w-full">Open WhatsApp Chat</Button>
            </a>
          </Card>
        </div>
      </section>
    </>
  );
}
