import { Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { SeoHead } from '@/components/common';
import { Badge, Button, Card, GlassPanel } from '@/components/ui';
import { useStoreSettings } from '@/hooks/useStoreSettings';
import { ROUTE_PATHS } from '@/routes/routePaths';

export default function ContactPage() {
  const { storeInfo, socialEntries, buildWhatsAppLink } = useStoreSettings();
  const storeName = storeInfo.name || 'ColorMatic';
  const locationText = [storeInfo.address, storeInfo.city].filter(Boolean).join(', ');
  const whatsappUrl = buildWhatsAppLink(
    `Assalam-o-Alaikum ${storeName}! I have a question about printing.`
  );

  return (
    <>
      <SeoHead
        title="Contact Us"
        description={`Reach the ${storeName} printing studio via WhatsApp, phone, or email for custom orders and support.`}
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
                  <p className="mt-0.5 text-sm text-muted">
                    {locationText || 'Address not configured yet'}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-ink">Studio Hours</p>
                  <p className="mt-0.5 text-sm text-muted">
                    {storeInfo.business_hours || 'Hours not configured yet'}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-ink">Phone</p>
                  {storeInfo.phone ? (
                    <a
                      href={`tel:${storeInfo.phone.replace(/\s+/g, '')}`}
                      className="mt-0.5 block text-sm text-muted hover:text-ink"
                    >
                      {storeInfo.phone}
                    </a>
                  ) : (
                    <p className="mt-0.5 text-sm text-muted">Not configured yet</p>
                  )}
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-ink">Email</p>
                  {storeInfo.email ? (
                    <a
                      href={`mailto:${storeInfo.email}`}
                      className="mt-0.5 block text-sm text-muted hover:text-ink"
                    >
                      {storeInfo.email}
                    </a>
                  ) : (
                    <p className="mt-0.5 text-sm text-muted">Not configured yet</p>
                  )}
                </div>
              </div>
            </div>

            {socialEntries.length > 0 && (
              <div className="flex flex-wrap gap-2 border-t border-white/45 pt-4">
                {socialEntries.map((item) => (
                  <a
                    key={item.key}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full border border-white/55 bg-white/55 px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-white/85"
                  >
                    {item.label}
                  </a>
                ))}
              </div>
            )}
          </Card>

          <GlassPanel variant="dark" className="flex flex-col justify-between rounded-card p-5 text-white sm:p-6">
            <div>
              <MessageCircle className="h-8 w-8 text-accent" aria-hidden="true" />
              <h2 className="mt-4 font-heading text-xl font-bold text-white">
                Fastest response on WhatsApp
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-white/80">
                Share your product name, dimensions, and quantity for quick artwork guidance or a
                custom quotation.
              </p>
            </div>
            {whatsappUrl ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6"
              >
                <Button className="w-full">Open WhatsApp Chat</Button>
              </a>
            ) : (
              <p className="mt-6 rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-xs text-white/80">
                WhatsApp number is not configured yet.
              </p>
            )}
          </GlassPanel>
        </div>
      </section>
    </>
  );
}
