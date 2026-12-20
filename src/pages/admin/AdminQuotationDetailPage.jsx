import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  FileDown,
  Lock,
  MessageCircle,
  PackageCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState, LoadingState, SeoHead } from '@/components/common';
import { Badge, Button, GlassPanel, Input, Select, Textarea } from '@/components/ui';
import {
  QUOTATION_STATUS_BADGE,
  computeQuotationTotals,
  getAllowedNextQuotationStatuses,
  getQuotationStatusLabel,
  isQuotationFinal,
  quotePricingSchema,
} from '@/config/quotations';
import { ROUTE_PATHS, getAdminOrderPath } from '@/routes/routePaths';
import {
  createSignedArtworkUrl,
  getAdminQuotation,
  markQuotationMessageMessaged,
  saveQuotationAdminNotes,
  saveQuotationPricing,
  updateQuotationStatus,
} from '@/services/adminQuotationService';
import { getAdminSiteSettings } from '@/services/settingsService';
import { formatCurrency } from '@/utils/formatCurrency';
import {
  buildWhatsAppUrl,
  generateWhatsAppMessage,
  normalizePakistaniWhatsAppNumber,
} from '@/utils/whatsappMessage';

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  textarea.remove();
}

function CopyButton({ value, label }) {
  const [copied, setCopied] = useState(false);

  if (!value) return null;

  const handleCopy = async () => {
    try {
      await copyText(String(value));
      setCopied(true);
      toast.success(`${label} copied.`);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error(`Could not copy ${label.toLowerCase()}.`);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={`Copy ${label}`}
      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/50 bg-white/40 text-ink transition-colors hover:bg-white/70"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  );
}

function formatActor(changedBy) {
  if (!changedBy) return 'System';
  return `Admin (${String(changedBy).slice(0, 8)})`;
}

export default function AdminQuotationDetailPage() {
  const { id } = useParams();

  const [quotation, setQuotation] = useState(null);
  const [items, setItems] = useState([]);
  const [history, setHistory] = useState([]);
  const [messageLogs, setMessageLogs] = useState([]);
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Pricing form state
  const [pricingItems, setPricingItems] = useState([]);
  const [deliveryFee, setDeliveryFee] = useState('0');
  const [validUntil, setValidUntil] = useState('');
  const [estimatedTurnaround, setEstimatedTurnaround] = useState('');
  const [quoteTerms, setQuoteTerms] = useState('');
  const [pricingErrors, setPricingErrors] = useState({});
  const [savingQuote, setSavingQuote] = useState(false);

  // Status control state
  const [nextStatus, setNextStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [savingStatus, setSavingStatus] = useState(false);

  // Internal notes state
  const [adminNotes, setAdminNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);

  // Manual WhatsApp message state
  const [messageText, setMessageText] = useState('');
  const [markingMessaged, setMarkingMessaged] = useState(false);

  // Short-lived signed artwork URLs (in memory only, 5-minute TTL)
  const [artworkUrls, setArtworkUrls] = useState({});
  const [loadingArtworkId, setLoadingArtworkId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [detail, adminSettings] = await Promise.all([
        getAdminQuotation(id),
        getAdminSiteSettings().catch(() => ({})),
      ]);

      setQuotation(detail.quotation);
      setItems(detail.items);
      setHistory(detail.history);
      setMessageLogs(detail.messageLogs);
      setSettings(adminSettings || {});

      setPricingItems(
        detail.items.map((item) => ({
          id: item.id,
          product_name_snapshot: item.product_name_snapshot,
          quantity: String(item.quantity ?? 1),
          unit_price:
            item.proposed_unit_price !== null && item.proposed_unit_price !== undefined
              ? String(item.proposed_unit_price)
              : '0',
        }))
      );
      setDeliveryFee(
        detail.quotation.delivery_fee !== null && detail.quotation.delivery_fee !== undefined
          ? String(detail.quotation.delivery_fee)
          : '0'
      );
      setValidUntil(detail.quotation.valid_until || '');
      setEstimatedTurnaround(detail.quotation.estimated_turnaround || '');
      setQuoteTerms(detail.quotation.quote_terms || '');
      setAdminNotes(detail.quotation.admin_notes || '');

      const allowed = getAllowedNextQuotationStatuses(detail.quotation.status);
      setNextStatus(allowed[0] || '');
      setStatusNote('');
      setArtworkUrls({});
    } catch (err) {
      const msg = err.message || 'Unable to load quotation.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const computedTotals = useMemo(
    () => computeQuotationTotals(pricingItems, deliveryFee),
    [pricingItems, deliveryFee]
  );

  // Build live preview so WhatsApp message reflects unsaved edits immediately
  useEffect(() => {
    if (!quotation) return;
    const liveQuotation = {
      ...quotation,
      delivery_fee: computedTotals.deliveryFee,
      proposed_total: computedTotals.total,
      valid_until: validUntil || quotation.valid_until,
      estimated_turnaround: estimatedTurnaround || quotation.estimated_turnaround,
    };
    const liveItems = items.map((item) => {
      const draft = pricingItems.find((p) => p.id === item.id);
      return draft ? { ...item, quantity: Number(draft.quantity) || item.quantity } : item;
    });
    setMessageText(
      generateWhatsAppMessage({
        template: 'quotation',
        quotation: liveQuotation,
        items: liveItems,
        settings,
      })
    );
  }, [
    quotation,
    items,
    pricingItems,
    computedTotals.deliveryFee,
    computedTotals.total,
    validUntil,
    estimatedTurnaround,
    settings,
  ]);

  const updatePricingItem = (itemId, field, value) => {
    setPricingItems((prev) =>
      prev.map((row) => (row.id === itemId ? { ...row, [field]: value } : row))
    );
  };

  const handleSavePricing = async (markQuoted) => {
    setPricingErrors({});
    const parsed = quotePricingSchema.safeParse({
      items: pricingItems.map((row) => ({
        id: row.id,
        quantity: row.quantity,
        unit_price: row.unit_price,
      })),
      delivery_fee: deliveryFee,
      valid_until: validUntil,
      estimated_turnaround: estimatedTurnaround,
      quote_terms: quoteTerms,
    });

    if (!parsed.success) {
      const fieldErrors = {};
      parsed.error.issues.forEach((issue) => {
        const key = issue.path.join('.');
        fieldErrors[key] = issue.message;
      });
      setPricingErrors(fieldErrors);
      toast.error(parsed.error.issues[0]?.message || 'Check the quote pricing fields.');
      return;
    }

    setSavingQuote(true);
    try {
      await saveQuotationPricing({
        quotationId: id,
        items: parsed.data.items,
        deliveryFee: parsed.data.delivery_fee,
        validUntil: parsed.data.valid_until || null,
        estimatedTurnaround: parsed.data.estimated_turnaround || null,
        quoteTerms: parsed.data.quote_terms || null,
        markQuoted,
      });
      toast.success(markQuoted ? 'Quote saved and marked as quoted.' : 'Quote pricing saved.');
      await load();
    } catch (err) {
      toast.error(err.message || 'Unable to save quote pricing.');
    } finally {
      setSavingQuote(false);
    }
  };

  const handleUpdateStatus = async () => {
    if (!nextStatus) return;
    setSavingStatus(true);
    try {
      await updateQuotationStatus(id, nextStatus, statusNote.trim());
      toast.success(`Status updated to ${getQuotationStatusLabel(nextStatus)}.`);
      await load();
    } catch (err) {
      toast.error(err.message || 'Unable to update quotation status.');
    } finally {
      setSavingStatus(false);
    }
  };

  const handleSaveNotes = async () => {
    setSavingNotes(true);
    try {
      await saveQuotationAdminNotes(id, adminNotes.trim());
      toast.success('Internal admin notes saved.');
    } catch (err) {
      toast.error(err.message || 'Unable to save notes.');
    } finally {
      setSavingNotes(false);
    }
  };

  const handleOpenArtwork = async (itemId, artworkPath) => {
    setLoadingArtworkId(itemId);
    try {
      const signedUrl = await createSignedArtworkUrl(artworkPath, 300);
      setArtworkUrls((prev) => ({
        ...prev,
        [itemId]: { url: signedUrl, expiresAt: Date.now() + 300_000 },
      }));
      toast.success('Private 5-minute link generated.');
    } catch (err) {
      toast.error(err.message || 'Unable to create signed artwork link.');
    } finally {
      setLoadingArtworkId(null);
    }
  };

  const handleCopyMessage = async () => {
    try {
      await copyText(messageText);
      toast.success('Message copied. The app cannot confirm it was sent.');
    } catch {
      toast.error('Could not copy the message.');
    }
  };

  const handleMarkMessaged = async () => {
    if (!messageText.trim()) {
      toast.error('Message text cannot be empty.');
      return;
    }
    setMarkingMessaged(true);
    try {
      await markQuotationMessageMessaged(id, messageText.trim());
      toast.success('Marked as messaged by an admin. Delivery is not confirmed.');
      const refreshed = await getAdminQuotation(id);
      setMessageLogs(refreshed.messageLogs);
    } catch (err) {
      toast.error(err.message || 'Unable to log message.');
    } finally {
      setMarkingMessaged(false);
    }
  };

  if (loading) return <LoadingState fullScreen label="Loading quotation…" />;

  if (error || !quotation) {
    return (
      <GlassPanel variant="solid" className="rounded-card p-6">
        <EmptyState
          title="Quotation not found"
          description={error || 'This quotation may have been removed or you may not have access.'}
          action={
            <Link to={ROUTE_PATHS.ADMIN_QUOTATIONS}>
              <Button variant="outline">Back to quotations</Button>
            </Link>
          }
        />
      </GlassPanel>
    );
  }

  const finalStatus = isQuotationFinal(quotation.status);
  const allowedNext = getAllowedNextQuotationStatuses(quotation.status);
  const normalizedWa = normalizePakistaniWhatsAppNumber(quotation.whatsapp || quotation.phone);
  const whatsappUrl = buildWhatsAppUrl(normalizedWa, messageText);
  const quickWhatsappUrl = buildWhatsAppUrl(
    normalizedWa,
    `Assalam-o-Alaikum ${quotation.customer_name || ''}, regarding your quote request ${quotation.quote_number}:`
  );

  return (
    <div className="transition-opacity duration-200">
      <SeoHead title={`Quotation ${quotation.quote_number}`} noindex />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <Link
            to={ROUTE_PATHS.ADMIN_QUOTATIONS}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink opacity-75 transition-opacity hover:opacity-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to quotations
          </Link>
          <h1 className="mt-2 break-words font-heading text-2xl font-extrabold text-ink sm:text-3xl">
            {quotation.quote_number}
          </h1>
          <p className="mt-1 text-xs text-ink opacity-75">
            Submitted {new Date(quotation.created_at).toLocaleString('en-PK')}
            {quotation.quoted_at
              ? ` · Quoted ${new Date(quotation.quoted_at).toLocaleString('en-PK')}`
              : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={QUOTATION_STATUS_BADGE[quotation.status] || 'neutral'}>
            {getQuotationStatusLabel(quotation.status)}
          </Badge>
          {quotation.converted_order_id && (
            <Link to={getAdminOrderPath(quotation.converted_order_id)}>
              <Button variant="outline" size="sm">
                View linked order
                <ExternalLink className="h-3.5 w-3.5" />
              </Button>
            </Link>
          )}
        </div>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-12">
        <div className="min-w-0 space-y-6 xl:col-span-8">
          {/* Customer Info */}
          <GlassPanel variant="solid" className="rounded-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-heading text-lg font-bold text-ink">Customer Information</h2>
              {quickWhatsappUrl ? (
                <a href={quickWhatsappUrl} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" size="sm">
                    <MessageCircle className="h-4 w-4" />
                    WhatsApp customer
                  </Button>
                </a>
              ) : (
                <Button variant="outline" size="sm" disabled>
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp unavailable
                </Button>
              )}
            </div>

            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
              <div className="min-w-0">
                <dt className="text-xs text-muted">Full name</dt>
                <dd className="mt-1 flex items-center gap-2 font-semibold text-ink">
                  <span className="truncate">{quotation.customer_name}</span>
                  <CopyButton value={quotation.customer_name} label="Name" />
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-xs text-muted">Company</dt>
                <dd className="mt-1 truncate text-ink">{quotation.company_name || '—'}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-xs text-muted">Phone</dt>
                <dd className="mt-1 flex items-center gap-2 text-ink">
                  <span className="truncate">{quotation.phone}</span>
                  <CopyButton value={quotation.phone} label="Phone" />
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-xs text-muted">WhatsApp</dt>
                <dd className="mt-1 flex items-center gap-2 text-ink">
                  <span className="truncate">{quotation.whatsapp || '—'}</span>
                  <CopyButton value={quotation.whatsapp} label="WhatsApp" />
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-xs text-muted">Email</dt>
                <dd className="mt-1 flex items-center gap-2 text-ink">
                  <span className="truncate">{quotation.email || '—'}</span>
                  <CopyButton value={quotation.email} label="Email" />
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-xs text-muted">City</dt>
                <dd className="mt-1 truncate text-ink">{quotation.city || '—'}</dd>
              </div>
              {quotation.notes && (
                <div className="sm:col-span-2">
                  <dt className="text-xs text-muted">Customer notes</dt>
                  <dd className="mt-1 whitespace-pre-wrap rounded-control border border-white/50 bg-white/40 p-3 text-ink">
                    {quotation.notes}
                  </dd>
                </div>
              )}
            </dl>
          </GlassPanel>

          {/* Requested Specifications & Private Artwork */}
          <GlassPanel variant="solid" className="overflow-hidden rounded-card">
            <div className="border-b border-white/45 px-5 py-4 sm:px-6">
              <h2 className="font-heading text-lg font-bold text-ink">
                Requested Specifications & Artwork
              </h2>
            </div>
            <div className="divide-y divide-white/35">
              {items.map((item) => {
                const customizationEntries = Object.entries(item.customization_snapshot || {});
                const signedInfo = artworkUrls[item.id];
                const isExpired = signedInfo && Date.now() >= signedInfo.expiresAt;

                return (
                  <div key={item.id} className="space-y-3 p-5 sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-ink">{item.product_name_snapshot}</p>
                        <p className="text-xs text-muted">
                          Requested quantity: {Number(item.quantity).toLocaleString('en-PK')}
                        </p>
                      </div>
                      {item.proposed_line_total !== null &&
                        item.proposed_line_total !== undefined && (
                          <p className="font-heading text-sm font-bold text-ink">
                            {formatCurrency(item.proposed_line_total)}
                          </p>
                        )}
                    </div>

                    <dl className="grid gap-3 text-xs sm:grid-cols-2">
                      <div>
                        <dt className="text-muted">Dimensions</dt>
                        <dd className="mt-0.5 font-medium text-ink">{item.dimensions || '—'}</dd>
                      </div>
                      <div>
                        <dt className="text-muted">Material / Stock</dt>
                        <dd className="mt-0.5 font-medium text-ink">{item.material || '—'}</dd>
                      </div>
                      <div>
                        <dt className="text-muted">Finishing</dt>
                        <dd className="mt-0.5 font-medium text-ink">{item.finishing || '—'}</dd>
                      </div>
                      <div>
                        <dt className="text-muted">Printing requirements</dt>
                        <dd className="mt-0.5 font-medium text-ink">
                          {item.printing_requirements || '—'}
                        </dd>
                      </div>
                    </dl>

                    {customizationEntries.length > 0 && (
                      <div className="rounded-control border border-white/50 bg-white/40 p-3 text-xs">
                        <p className="mb-1.5 font-semibold text-ink">Selected options</p>
                        <div className="space-y-1">
                          {customizationEntries.map(([key, value]) => (
                            <p key={key} className="text-muted">
                              <span className="font-medium text-ink">{value?.label || key}:</span>{' '}
                              {value?.value || String(value)}
                            </p>
                          ))}
                        </div>
                      </div>
                    )}

                    {item.artwork_path && (
                      <div className="flex flex-col gap-2 rounded-control border border-white/50 bg-white/35 p-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <p className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                            <Lock className="h-3.5 w-3.5 text-accent-hover" aria-hidden="true" />
                            Private artwork file
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-muted">
                            {item.artwork_path.split('/').pop()}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            loading={loadingArtworkId === item.id}
                            onClick={() => handleOpenArtwork(item.id, item.artwork_path)}
                          >
                            <FileDown className="h-3.5 w-3.5" />
                            {signedInfo && !isExpired ? 'Refresh 5-min link' : 'Generate 5-min link'}
                          </Button>
                          {signedInfo && !isExpired && (
                            <a href={signedInfo.url} target="_blank" rel="noopener noreferrer">
                              <Button size="sm">
                                Open file
                                <ExternalLink className="h-3.5 w-3.5" />
                              </Button>
                            </a>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </GlassPanel>

          {/* Quote Pricing Form */}
          <GlassPanel variant="solid" className="rounded-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-heading text-lg font-bold text-ink">Quote Pricing</h2>
                <p className="mt-0.5 text-xs text-muted">
                  Totals are recalculated and verified server-side when saved.
                </p>
              </div>
              {finalStatus && (
                <Badge variant="neutral">Read-only ({getQuotationStatusLabel(quotation.status)})</Badge>
              )}
            </div>

            <div className="mt-4 space-y-4">
              {pricingItems.map((row, index) => {
                const lineTotal =
                  Math.max(0, Number(row.quantity) || 0) * Math.max(0, Number(row.unit_price) || 0);
                return (
                  <div
                    key={row.id}
                    className="rounded-control border border-white/50 bg-white/35 p-4"
                  >
                    <p className="text-sm font-semibold text-ink">{row.product_name_snapshot}</p>
                    <div className="mt-3 grid gap-3 sm:grid-cols-3">
                      <Input
                        label="Quantity"
                        type="number"
                        min="1"
                        step="1"
                        disabled={finalStatus}
                        value={row.quantity}
                        error={pricingErrors[`items.${index}.quantity`]}
                        onChange={(e) => updatePricingItem(row.id, 'quantity', e.target.value)}
                      />
                      <Input
                        label="Unit price (PKR)"
                        type="number"
                        min="0"
                        step="0.01"
                        disabled={finalStatus}
                        value={row.unit_price}
                        error={pricingErrors[`items.${index}.unit_price`]}
                        onChange={(e) => updatePricingItem(row.id, 'unit_price', e.target.value)}
                      />
                      <div className="space-y-1.5">
                        <span className="block text-sm font-medium text-ink">Line total</span>
                        <div className="flex h-11 items-center rounded-full border border-white/50 bg-white/45 px-4 font-heading text-sm font-bold text-ink">
                          {formatCurrency(lineTotal)}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}

              <div className="grid gap-3 sm:grid-cols-3">
                <Input
                  label="Delivery fee (PKR)"
                  type="number"
                  min="0"
                  step="0.01"
                  disabled={finalStatus}
                  value={deliveryFee}
                  error={pricingErrors.delivery_fee}
                  onChange={(e) => setDeliveryFee(e.target.value)}
                />
                <Input
                  label="Valid until"
                  type="date"
                  disabled={finalStatus}
                  value={validUntil}
                  error={pricingErrors.valid_until}
                  onChange={(e) => setValidUntil(e.target.value)}
                />
                <Input
                  label="Estimated turnaround"
                  placeholder="e.g. 4–6 working days"
                  disabled={finalStatus}
                  value={estimatedTurnaround}
                  error={pricingErrors.estimated_turnaround}
                  onChange={(e) => setEstimatedTurnaround(e.target.value)}
                />
              </div>

              <Textarea
                label="Quote terms / customer-facing notes"
                rows={3}
                disabled={finalStatus}
                placeholder="Advance payment requirement, color tolerance, or delivery terms…"
                value={quoteTerms}
                error={pricingErrors.quote_terms}
                onChange={(e) => setQuoteTerms(e.target.value)}
              />

              <div className="rounded-control border border-white/50 bg-white/45 p-4">
                <dl className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-ink opacity-75">
                    <dt>Subtotal</dt>
                    <dd>{formatCurrency(computedTotals.subtotal)}</dd>
                  </div>
                  <div className="flex justify-between text-ink opacity-75">
                    <dt>Delivery fee</dt>
                    <dd>{formatCurrency(computedTotals.deliveryFee)}</dd>
                  </div>
                  <div className="flex justify-between border-t border-white/50 pt-2 font-heading text-base font-extrabold text-ink">
                    <dt>Computed quote total</dt>
                    <dd>{formatCurrency(computedTotals.total)}</dd>
                  </div>
                </dl>
              </div>

              {!finalStatus && (
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    loading={savingQuote}
                    onClick={() => handleSavePricing(false)}
                  >
                    Save draft quote
                  </Button>
                  <Button loading={savingQuote} onClick={() => handleSavePricing(true)}>
                    Save &amp; mark quoted
                  </Button>
                </div>
              )}
            </div>
          </GlassPanel>

          {/* Status History */}
          <GlassPanel variant="solid" className="rounded-card p-5 sm:p-6">
            <h2 className="font-heading text-lg font-bold text-ink">Status History</h2>
            {history.length === 0 ? (
              <p className="mt-3 text-sm text-muted">No status changes recorded yet.</p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[480px] text-left text-sm">
                  <thead className="border-b border-white/50 text-xs uppercase text-ink opacity-75">
                    <tr>
                      <th className="py-2 pr-4">Change</th>
                      <th className="py-2 pr-4">Changed by</th>
                      <th className="py-2 pr-4">When</th>
                      <th className="py-2">Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/35">
                    {history.map((entry) => (
                      <tr key={entry.id}>
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-2 font-medium text-ink">
                            <PackageCheck
                              className="h-4 w-4 shrink-0 text-accent-hover"
                              aria-hidden="true"
                            />
                            <span>
                              {entry.from_status
                                ? `${getQuotationStatusLabel(entry.from_status)} → `
                                : ''}
                              {getQuotationStatusLabel(entry.to_status)}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 pr-4 text-xs text-muted">
                          {formatActor(entry.changed_by)}
                        </td>
                        <td className="py-3 pr-4 text-xs text-muted">
                          {new Date(entry.created_at).toLocaleString('en-PK')}
                        </td>
                        <td className="py-3 text-xs text-ink">{entry.note || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </GlassPanel>
        </div>

        {/* Right sidebar */}
        <div className="min-w-0 space-y-6 xl:col-span-4">
          {/* Status Control */}
          <GlassPanel variant="solid" className="space-y-4 rounded-card p-5 sm:p-6">
            <h2 className="font-heading text-lg font-bold text-ink">Workflow Status</h2>
            {finalStatus ? (
              <p className="rounded-control border border-white/50 bg-white/40 p-3 text-xs text-ink opacity-80">
                <strong>{getQuotationStatusLabel(quotation.status)}</strong> is a final status and
                cannot be changed.
              </p>
            ) : (
              <>
                <Select
                  label="Next allowed status"
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value)}
                >
                  {allowedNext.map((option) => (
                    <option key={option} value={option}>
                      {getQuotationStatusLabel(option)}
                    </option>
                  ))}
                </Select>
                <Textarea
                  label="Status note (optional)"
                  rows={2}
                  placeholder="Reason or short note for the history log"
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                />
                <Button
                  className="w-full"
                  loading={savingStatus}
                  disabled={!nextStatus}
                  onClick={handleUpdateStatus}
                >
                  Update status
                </Button>
              </>
            )}
          </GlassPanel>

          {/* Internal Admin Notes */}
          <GlassPanel variant="solid" className="space-y-4 rounded-card p-5 sm:p-6">
            <div>
              <h2 className="font-heading text-lg font-bold text-ink">Internal Admin Notes</h2>
              <p className="mt-0.5 text-xs text-muted">
                Internal only — never shown to customers or included in messages.
              </p>
            </div>
            <Textarea
              label="Notes"
              rows={4}
              value={adminNotes}
              placeholder="Supplier quote, paper stock check, follow-up details…"
              onChange={(e) => setAdminNotes(e.target.value)}
            />
            <Button
              variant="outline"
              className="w-full"
              loading={savingNotes}
              onClick={handleSaveNotes}
            >
              Save internal notes
            </Button>
          </GlassPanel>

          {/* Manual Customer Message Panel */}
          <GlassPanel variant="solid" className="space-y-4 rounded-card p-5 sm:p-6">
            <div>
              <h2 className="font-heading text-lg font-bold text-ink">Customer Quote Message</h2>
              <p className="mt-0.5 text-xs text-muted">
                Uses your saved quotation template. Review before copying or opening WhatsApp.
              </p>
            </div>

            <Textarea
              label="Editable message"
              rows={12}
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
            />

            <p className="text-xs text-muted">
              The app cannot confirm whether this message was sent or delivered.
            </p>

            {!whatsappUrl && (
              <p className="text-xs font-medium text-danger" role="alert">
                Invalid WhatsApp number. Verify the customer&apos;s phone or WhatsApp number.
              </p>
            )}

            <div className="grid gap-2 sm:grid-cols-2">
              <Button variant="outline" onClick={handleCopyMessage}>
                <Copy className="h-4 w-4" />
                Copy message
              </Button>
              {whatsappUrl ? (
                <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                  <Button className="w-full">
                    <MessageCircle className="h-4 w-4" />
                    Open in WhatsApp
                  </Button>
                </a>
              ) : (
                <Button disabled className="w-full">
                  <MessageCircle className="h-4 w-4" />
                  Open in WhatsApp
                </Button>
              )}
            </div>

            <Button
              variant="outline"
              className="w-full"
              loading={markingMessaged}
              onClick={handleMarkMessaged}
            >
              Mark as messaged
            </Button>
            <p className="text-[11px] text-muted">
              Admin-recorded only. This is not provider-confirmed delivery.
            </p>

            {messageLogs.length > 0 && (
              <div className="border-t border-white/45 pt-3 text-xs">
                <p className="font-semibold text-ink">Admin message log</p>
                <div className="mt-2 space-y-1.5">
                  {messageLogs.map((log) => (
                    <p key={log.id} className="text-muted">
                      Quotation · {new Date(log.created_at).toLocaleString('en-PK')}
                    </p>
                  ))}
                </div>
              </div>
            )}
          </GlassPanel>
        </div>
      </div>
    </div>
  );
}
