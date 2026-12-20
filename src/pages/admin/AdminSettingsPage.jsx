import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Globe,
  MessageSquareText,
  RotateCcw,
  Save,
  Store,
  Trash2,
  Truck,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import { LoadingState, SeoHead } from '@/components/common';
import { Badge, Button, GlassPanel, Input, Select, Textarea } from '@/components/ui';
import {
  DEFAULT_MESSAGE_TEMPLATES,
  SETTING_KEYS,
  SAMPLE_ORDER_ITEMS_PREVIEW,
  SAMPLE_ORDER_PREVIEW,
  SAMPLE_QUOTATION_ITEMS_PREVIEW,
  SAMPLE_QUOTATION_PREVIEW,
  TEMPLATE_DEFINITIONS,
  deliverySettingsSchema,
  findUnknownPlaceholders,
  getSettingsCompleteness,
  isBankTransferConfigured,
  isValidPakistaniIban,
  mergeWithDefaults,
  messageTemplatesSchema,
  normalizeIban,
  paymentMethodsSchema,
  seoDefaultsSchema,
  storeInfoSchema,
} from '@/config/settings';
import {
  deleteSiteAsset,
  getAdminSiteSettings,
  saveSiteSetting,
  uploadSiteAsset,
} from '@/services/settingsService';
import { resolveCatalogImageUrl } from '@/services/storageService';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { cn } from '@/utils/cn';
import {
  generateWhatsAppMessage,
  normalizePakistaniWhatsAppNumber,
} from '@/utils/whatsappMessage';

const TABS = [
  { id: 'store', label: 'Store info', icon: Store },
  { id: 'delivery', label: 'Delivery', icon: Truck },
  { id: 'payment', label: 'Payment', icon: CreditCard },
  { id: 'templates', label: 'Message templates', icon: MessageSquareText },
  { id: 'seo', label: 'SEO defaults', icon: Globe },
];

const VALID_TAB_IDS = new Set(TABS.map((t) => t.id));

function extractZodErrors(zodError) {
  const fieldErrors = {};
  for (const issue of zodError.issues || []) {
    const path = issue.path.join('.');
    if (!fieldErrors[path]) fieldErrors[path] = issue.message;
  }
  return fieldErrors;
}

function ToggleRow({ id, label, description, checked, onChange, disabled = false }) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-2xl border border-white/50 bg-white/45 p-4">
      <div className="min-w-0">
        <label htmlFor={id} className="block text-sm font-semibold text-ink">
          {label}
        </label>
        {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-none',
          checked ? 'border-ink bg-ink' : 'border-border-strong bg-white/70',
          disabled && 'cursor-not-allowed opacity-50'
        )}
      >
        <span
          className={cn(
            'inline-block h-5 w-5 rounded-full transition-transform',
            checked ? 'translate-x-6 bg-white' : 'translate-x-1 bg-ink opacity-70'
          )}
        />
      </button>
    </div>
  );
}

function TabFooter({ isDirty, saving, onReset, onSave }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/45 pt-5">
      <div className="flex items-center gap-2 text-xs font-medium text-muted">
        {isDirty ? (
          <Badge variant="warning">Unsaved changes</Badge>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-success">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            All changes saved
          </span>
        )}
      </div>
      <div className="flex items-center gap-2">
        {isDirty && (
          <Button type="button" variant="outline" disabled={saving} onClick={onReset}>
            Discard
          </Button>
        )}
        <Button type="button" loading={saving} disabled={!isDirty || saving} onClick={onSave}>
          <Save className="h-4 w-4" aria-hidden="true" />
          Save changes
        </Button>
      </div>
    </div>
  );
}

export default function AdminSettingsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const applyPublicSetting = useSettingsStore((state) => state.applyPublicSetting);

  const initialHash = location.hash.replace('#', '');
  const activeTab = VALID_TAB_IDS.has(initialHash) ? initialHash : 'store';

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saved, setSaved] = useState(() => mergeWithDefaults());

  const [storeForm, setStoreForm] = useState(() => mergeWithDefaults()[SETTING_KEYS.STORE_INFO]);
  const [deliveryForm, setDeliveryForm] = useState(() => mergeWithDefaults()[SETTING_KEYS.DELIVERY]);
  const [paymentForm, setPaymentForm] = useState(() => mergeWithDefaults()[SETTING_KEYS.PAYMENT]);
  const [templatesForm, setTemplatesForm] = useState(() => mergeWithDefaults()[SETTING_KEYS.TEMPLATES]);
  const [seoForm, setSeoForm] = useState(() => mergeWithDefaults()[SETTING_KEYS.SEO]);

  const [selectedTemplateKey, setSelectedTemplateKey] = useState('order_confirmed');
  const [errors, setErrors] = useState({});
  const [savingTab, setSavingTab] = useState('');
  const [uploadingAsset, setUploadingAsset] = useState('');

  const templateTextareaRef = useRef(null);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const raw = await getAdminSiteSettings();
      const merged = mergeWithDefaults(raw);
      setSaved(merged);
      setStoreForm(merged[SETTING_KEYS.STORE_INFO]);
      setDeliveryForm(merged[SETTING_KEYS.DELIVERY]);
      setPaymentForm(merged[SETTING_KEYS.PAYMENT]);
      setTemplatesForm(merged[SETTING_KEYS.TEMPLATES]);
      setSeoForm(merged[SETTING_KEYS.SEO]);
    } catch (error) {
      setLoadError(error?.message || 'Unable to load site settings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const selectTab = (tabId) => {
    setErrors({});
    navigate({ pathname: location.pathname, hash: `#${tabId}` }, { replace: true });
  };

  const dirty = useMemo(
    () => ({
      store: JSON.stringify(storeForm) !== JSON.stringify(saved[SETTING_KEYS.STORE_INFO]),
      delivery: JSON.stringify(deliveryForm) !== JSON.stringify(saved[SETTING_KEYS.DELIVERY]),
      payment: JSON.stringify(paymentForm) !== JSON.stringify(saved[SETTING_KEYS.PAYMENT]),
      templates: JSON.stringify(templatesForm) !== JSON.stringify(saved[SETTING_KEYS.TEMPLATES]),
      seo: JSON.stringify(seoForm) !== JSON.stringify(saved[SETTING_KEYS.SEO]),
    }),
    [storeForm, deliveryForm, paymentForm, templatesForm, seoForm, saved]
  );

  const missingFields = useMemo(() => getSettingsCompleteness(saved), [saved]);
  const normalizedWhatsappPreview = useMemo(
    () => normalizePakistaniWhatsAppNumber(storeForm.whatsapp),
    [storeForm.whatsapp]
  );
  const bankReady = useMemo(
    () => isBankTransferConfigured(paymentForm.bank_transfer),
    [paymentForm.bank_transfer]
  );

  const activeTemplateDef = useMemo(
    () => TEMPLATE_DEFINITIONS.find((item) => item.key === selectedTemplateKey) || TEMPLATE_DEFINITIONS[0],
    [selectedTemplateKey]
  );

  const activeUnknownPlaceholders = useMemo(
    () => findUnknownPlaceholders(templatesForm[selectedTemplateKey], activeTemplateDef.placeholders),
    [templatesForm, selectedTemplateKey, activeTemplateDef]
  );

  const templatePreviewText = useMemo(() => {
    const previewSettings = {
      [SETTING_KEYS.STORE_INFO]: storeForm,
      [SETTING_KEYS.PAYMENT]: {
        ...paymentForm,
        bank_transfer: {
          ...paymentForm.bank_transfer,
          configured: bankReady,
        },
      },
      [SETTING_KEYS.TEMPLATES]: templatesForm,
    };

    if (selectedTemplateKey === 'quotation') {
      return generateWhatsAppMessage({
        template: 'quotation',
        quotation: SAMPLE_QUOTATION_PREVIEW,
        items: SAMPLE_QUOTATION_ITEMS_PREVIEW,
        settings: previewSettings,
      });
    }

    return generateWhatsAppMessage({
      template: selectedTemplateKey,
      order: {
        ...SAMPLE_ORDER_PREVIEW,
        payment_method: selectedTemplateKey === 'payment_instructions' ? 'bank_transfer' : 'cod',
      },
      items: SAMPLE_ORDER_ITEMS_PREVIEW,
      settings: previewSettings,
      reason: 'Customer requested cancellation before printing.',
    });
  }, [selectedTemplateKey, storeForm, paymentForm, templatesForm, bankReady]);

  const handleSaveStore = async () => {
    const parsed = storeInfoSchema.safeParse(storeForm);
    if (!parsed.success) {
      setErrors(extractZodErrors(parsed.error));
      toast.error('Please fix the highlighted store info fields.');
      return;
    }

    const previous = saved[SETTING_KEYS.STORE_INFO];
    const nextValue = {
      ...parsed.data,
      whatsapp: parsed.data.whatsapp ? normalizePakistaniWhatsAppNumber(parsed.data.whatsapp) || '' : '',
    };

    setErrors({});
    setSavingTab('store');
    try {
      await saveSiteSetting(SETTING_KEYS.STORE_INFO, nextValue, {
        isPublic: true,
        previousValue: previous,
      });
      if (previous.logo_path && previous.logo_path !== nextValue.logo_path) {
        await deleteSiteAsset(previous.logo_path);
      }
      setSaved((prev) => ({ ...prev, [SETTING_KEYS.STORE_INFO]: nextValue }));
      setStoreForm(nextValue);
      applyPublicSetting(SETTING_KEYS.STORE_INFO, nextValue);
      toast.success('Store info saved.');
    } catch (error) {
      toast.error(error?.message || 'Unable to save store info.');
    } finally {
      setSavingTab('');
    }
  };

  const handleSaveDelivery = async () => {
    const parsed = deliverySettingsSchema.safeParse(deliveryForm);
    if (!parsed.success) {
      setErrors(extractZodErrors(parsed.error));
      toast.error('Please fix the highlighted delivery fields.');
      return;
    }

    // Store 0 when threshold is blank so create-order disables free delivery instead of falling back to 10000.
    const nextValue = {
      flat_fee_pkr: Number(parsed.data.flat_fee_pkr),
      free_delivery_threshold_pkr:
        parsed.data.free_delivery_threshold_pkr === '' || parsed.data.free_delivery_threshold_pkr === null
          ? 0
          : Number(parsed.data.free_delivery_threshold_pkr),
      estimated_days_label: parsed.data.estimated_days_label,
    };

    setErrors({});
    setSavingTab('delivery');
    try {
      await saveSiteSetting(SETTING_KEYS.DELIVERY, nextValue, {
        isPublic: true,
        previousValue: saved[SETTING_KEYS.DELIVERY],
      });
      setSaved((prev) => ({ ...prev, [SETTING_KEYS.DELIVERY]: nextValue }));
      setDeliveryForm(nextValue);
      applyPublicSetting(SETTING_KEYS.DELIVERY, nextValue);
      toast.success('Delivery settings saved.');
    } catch (error) {
      toast.error(error?.message || 'Unable to save delivery settings.');
    } finally {
      setSavingTab('');
    }
  };

  const handleSavePayment = async () => {
    const parsed = paymentMethodsSchema.safeParse(paymentForm);
    if (!parsed.success) {
      setErrors(extractZodErrors(parsed.error));
      toast.error('Please fix the highlighted payment fields.');
      return;
    }

    const normalizedIbanValue = normalizeIban(parsed.data.bank_transfer.iban);
    const nextBank = {
      ...parsed.data.bank_transfer,
      iban: normalizedIbanValue,
      configured: isBankTransferConfigured({
        ...parsed.data.bank_transfer,
        iban: normalizedIbanValue,
      }),
    };
    const nextValue = {
      cod: parsed.data.cod,
      bank_transfer: nextBank,
    };

    setErrors({});
    setSavingTab('payment');
    try {
      await saveSiteSetting(SETTING_KEYS.PAYMENT, nextValue, {
        isPublic: true,
        previousValue: saved[SETTING_KEYS.PAYMENT],
      });
      setSaved((prev) => ({ ...prev, [SETTING_KEYS.PAYMENT]: nextValue }));
      setPaymentForm(nextValue);
      applyPublicSetting(SETTING_KEYS.PAYMENT, nextValue);
      toast.success('Payment settings saved.');
    } catch (error) {
      toast.error(error?.message || 'Unable to save payment settings.');
    } finally {
      setSavingTab('');
    }
  };

  const handleSaveTemplates = async () => {
    const parsed = messageTemplatesSchema.safeParse(templatesForm);
    if (!parsed.success) {
      const nextErrors = extractZodErrors(parsed.error);
      setErrors(nextErrors);
      const firstKey = Object.keys(nextErrors)[0];
      if (firstKey) setSelectedTemplateKey(firstKey);
      toast.error('Fix invalid placeholders or message lengths before saving.');
      return;
    }

    setErrors({});
    setSavingTab('templates');
    try {
      await saveSiteSetting(SETTING_KEYS.TEMPLATES, parsed.data, {
        isPublic: false,
        previousValue: saved[SETTING_KEYS.TEMPLATES],
      });
      setSaved((prev) => ({ ...prev, [SETTING_KEYS.TEMPLATES]: parsed.data }));
      setTemplatesForm(parsed.data);
      toast.success('Message templates saved (admin-only).');
    } catch (error) {
      toast.error(error?.message || 'Unable to save message templates.');
    } finally {
      setSavingTab('');
    }
  };

  const handleSaveSeo = async () => {
    const parsed = seoDefaultsSchema.safeParse(seoForm);
    if (!parsed.success) {
      setErrors(extractZodErrors(parsed.error));
      toast.error('Please fix the highlighted SEO fields.');
      return;
    }

    const previous = saved[SETTING_KEYS.SEO];
    setErrors({});
    setSavingTab('seo');
    try {
      await saveSiteSetting(SETTING_KEYS.SEO, parsed.data, {
        isPublic: true,
        previousValue: previous,
      });
      if (previous.og_image_path && previous.og_image_path !== parsed.data.og_image_path) {
        await deleteSiteAsset(previous.og_image_path);
      }
      setSaved((prev) => ({ ...prev, [SETTING_KEYS.SEO]: parsed.data }));
      setSeoForm(parsed.data);
      applyPublicSetting(SETTING_KEYS.SEO, parsed.data);
      toast.success('SEO defaults saved.');
    } catch (error) {
      toast.error(error?.message || 'Unable to save SEO defaults.');
    } finally {
      setSavingTab('');
    }
  };

  const handleAssetUpload = async (event, kind) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploadingAsset(kind);
    try {
      const path = await uploadSiteAsset(file, kind);
      if (kind === 'logo') {
        const previousUnsaved = storeForm.logo_path;
        if (previousUnsaved && previousUnsaved !== saved[SETTING_KEYS.STORE_INFO].logo_path) {
          await deleteSiteAsset(previousUnsaved);
        }
        setStoreForm((prev) => ({ ...prev, logo_path: path }));
        toast.success('Logo uploaded. Click "Save changes" to apply it.');
      } else {
        const previousUnsaved = seoForm.og_image_path;
        if (previousUnsaved && previousUnsaved !== saved[SETTING_KEYS.SEO].og_image_path) {
          await deleteSiteAsset(previousUnsaved);
        }
        setSeoForm((prev) => ({ ...prev, og_image_path: path }));
        toast.success('Social share image uploaded. Click "Save changes" to apply it.');
      }
    } catch (error) {
      toast.error(error?.message || 'Upload failed.');
    } finally {
      setUploadingAsset('');
    }
  };

  const handleRemoveAsset = async (kind) => {
    if (kind === 'logo') {
      const current = storeForm.logo_path;
      if (current && current !== saved[SETTING_KEYS.STORE_INFO].logo_path) {
        await deleteSiteAsset(current);
      }
      setStoreForm((prev) => ({ ...prev, logo_path: '' }));
    } else {
      const current = seoForm.og_image_path;
      if (current && current !== saved[SETTING_KEYS.SEO].og_image_path) {
        await deleteSiteAsset(current);
      }
      setSeoForm((prev) => ({ ...prev, og_image_path: '' }));
    }
  };

  const insertPlaceholder = (token) => {
    const insertion = `{${token}}`;
    const textarea = templateTextareaRef.current;
    const current = templatesForm[selectedTemplateKey] || '';
    if (!textarea) {
      setTemplatesForm((prev) => ({ ...prev, [selectedTemplateKey]: `${current}${insertion}` }));
      return;
    }
    const start = textarea.selectionStart ?? current.length;
    const end = textarea.selectionEnd ?? current.length;
    const next = `${current.slice(0, start)}${insertion}${current.slice(end)}`;
    setTemplatesForm((prev) => ({ ...prev, [selectedTemplateKey]: next }));
    window.requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start + insertion.length, start + insertion.length);
    });
  };

  if (loading) {
    return <LoadingState label="Loading site settings…" />;
  }

  return (
    <div className="space-y-6 transition-opacity duration-150">
      <SeoHead title="Site Settings" noindex />

      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">Configuration</p>
        <h1 className="mt-1 font-heading text-2xl font-extrabold text-ink sm:text-3xl">
          Site Settings
        </h1>
        <p className="mt-1 text-sm text-muted">
          Manage storefront details, delivery charges, payment instructions, WhatsApp templates, and SEO defaults.
        </p>
      </div>

      {loadError && (
        <GlassPanel variant="solid" className="rounded-card border-red-700/30 p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5 text-sm text-danger">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <p>{loadError}</p>
            </div>
            <Button variant="outline" onClick={loadSettings}>Retry</Button>
          </div>
        </GlassPanel>
      )}

      {/* Completeness Panel */}
      <GlassPanel variant="solid" className="rounded-card p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            {missingFields.length === 0 ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden="true" />
            ) : (
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden="true" />
            )}
            <div>
              <h2 className="font-heading text-base font-bold text-ink">
                {missingFields.length === 0
                  ? 'Storefront setup is complete'
                  : 'Complete your storefront settings'}
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                {missingFields.length === 0
                  ? 'All required contact details and payment methods are configured.'
                  : `${missingFields.length} required item${missingFields.length === 1 ? '' : 's'} still missing from saved settings.`}
              </p>
            </div>
          </div>
          {missingFields.length > 0 && <Badge variant="warning">{missingFields.length} missing</Badge>}
        </div>

        {missingFields.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {missingFields.map((item) => (
              <button
                key={item.field}
                type="button"
                onClick={() => selectTab(item.tab)}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-700/35 bg-warning-soft px-3 py-1.5 text-xs font-semibold text-warning transition-colors hover:bg-white/80"
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </GlassPanel>

      {/* Pill Tabs */}
      <div
        role="tablist"
        aria-label="Settings sections"
        className="flex flex-wrap gap-2"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          const isDirty = dirty[tab.id];
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => selectTab(tab.id)}
              className={cn(
                'inline-flex min-h-[42px] items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors',
                isActive
                  ? 'border-ink bg-ink text-white shadow-subtle'
                  : 'border-white/50 bg-white/45 text-ink hover:bg-white/70'
              )}
            >
              <Icon className={cn('h-4 w-4 shrink-0', isActive ? 'text-white' : 'text-ink opacity-75')} aria-hidden="true" />
              <span>{tab.label}</span>
              {isDirty && (
                <span
                  aria-label="Unsaved changes"
                  className={cn('h-2 w-2 rounded-full', isActive ? 'bg-sun' : 'bg-warning')}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Store Info */}
      {activeTab === 'store' && (
        <GlassPanel variant="solid" className="space-y-6 rounded-card p-5 sm:p-6">
          <div>
            <h2 className="font-heading text-lg font-bold text-ink">Store Information</h2>
            <p className="mt-1 text-xs text-muted">
              Displayed publicly across the storefront header, footer, contact page, and customer messages.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Store name"
              required
              value={storeForm.name}
              error={errors.name}
              onChange={(e) => setStoreForm((prev) => ({ ...prev, name: e.target.value }))}
            />
            <Input
              label="Tagline"
              value={storeForm.tagline}
              error={errors.tagline}
              onChange={(e) => setStoreForm((prev) => ({ ...prev, tagline: e.target.value }))}
              placeholder="Precision Printing & Custom Branding"
            />
            <Input
              label="Email"
              type="email"
              value={storeForm.email}
              error={errors.email}
              onChange={(e) => setStoreForm((prev) => ({ ...prev, email: e.target.value }))}
              placeholder="studio@yourdomain.pk"
            />
            <Input
              label="Phone number"
              value={storeForm.phone}
              error={errors.phone}
              onChange={(e) => setStoreForm((prev) => ({ ...prev, phone: e.target.value }))}
              placeholder="+92 300 1234567"
            />
            <Input
              label="WhatsApp number"
              value={storeForm.whatsapp}
              error={errors.whatsapp}
              hint={
                normalizedWhatsappPreview
                  ? `Preview link: wa.me/${normalizedWhatsappPreview}`
                  : 'Enter a Pakistani mobile number to preview wa.me link.'
              }
              onChange={(e) => setStoreForm((prev) => ({ ...prev, whatsapp: e.target.value }))}
              placeholder="03001234567 or +92 300 1234567"
            />
            <Input
              label="City"
              value={storeForm.city}
              error={errors.city}
              onChange={(e) => setStoreForm((prev) => ({ ...prev, city: e.target.value }))}
              placeholder="Islamabad, Pakistan"
            />
          </div>

          <Textarea
            label="Studio address"
            rows={2}
            value={storeForm.address}
            error={errors.address}
            onChange={(e) => setStoreForm((prev) => ({ ...prev, address: e.target.value }))}
            placeholder="Street, plaza, sector, landmark"
          />

          <Textarea
            label="Business hours"
            rows={2}
            value={storeForm.business_hours}
            error={errors.business_hours}
            onChange={(e) => setStoreForm((prev) => ({ ...prev, business_hours: e.target.value }))}
            placeholder="Mon – Sat, 10:00 AM – 7:00 PM PKT"
          />

          {/* Logo upload */}
          <div className="space-y-2 border-t border-white/45 pt-5">
            <h3 className="font-heading text-sm font-bold text-ink">Store logo</h3>
            <p className="text-xs text-muted">PNG, JPG, WebP, or SVG. Maximum 1 MB. Replacing removes the old file when saved.</p>
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border border-white/60 bg-white/75">
                {storeForm.logo_path ? (
                  <img
                    src={resolveCatalogImageUrl(storeForm.logo_path)}
                    alt="Store logo preview"
                    className="h-full w-full object-contain p-1.5"
                  />
                ) : (
                  <span className="font-heading text-sm font-extrabold text-muted">CM</span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-black/20 bg-white/65 px-4 text-xs font-semibold text-ink transition-colors hover:bg-white/90">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  {uploadingAsset === 'logo' ? 'Uploading…' : storeForm.logo_path ? 'Replace logo' : 'Upload logo'}
                  <input
                    type="file"
                    className="sr-only"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    disabled={uploadingAsset === 'logo'}
                    onChange={(e) => handleAssetUpload(e, 'logo')}
                  />
                </label>
                {storeForm.logo_path && (
                  <Button type="button" variant="outline" size="sm" onClick={() => handleRemoveAsset('logo')}>
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Remove
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* Social links */}
          <div className="space-y-4 border-t border-white/45 pt-5">
            <h3 className="font-heading text-sm font-bold text-ink">Social links (optional)</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              {['facebook', 'instagram', 'tiktok', 'youtube'].map((network) => (
                <Input
                  key={network}
                  label={network.charAt(0).toUpperCase() + network.slice(1)}
                  type="url"
                  value={storeForm.social_links?.[network] || ''}
                  error={errors[`social_links.${network}`]}
                  placeholder={`https://${network}.com/...`}
                  onChange={(e) =>
                    setStoreForm((prev) => ({
                      ...prev,
                      social_links: {
                        ...prev.social_links,
                        [network]: e.target.value,
                      },
                    }))
                  }
                />
              ))}
            </div>
          </div>

          <TabFooter
            isDirty={dirty.store}
            saving={savingTab === 'store'}
            onReset={() => {
              setErrors({});
              setStoreForm(saved[SETTING_KEYS.STORE_INFO]);
            }}
            onSave={handleSaveStore}
          />
        </GlassPanel>
      )}

      {/* Tab 2: Delivery */}
      {activeTab === 'delivery' && (
        <GlassPanel variant="solid" className="space-y-6 rounded-card p-5 sm:p-6">
          <div>
            <h2 className="font-heading text-lg font-bold text-ink">Delivery Settings</h2>
            <p className="mt-1 text-xs text-muted">
              Used for cart estimates and enforced server-side when orders are created.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Flat delivery fee (PKR)"
              type="number"
              min="0"
              step="1"
              value={deliveryForm.flat_fee_pkr}
              error={errors.flat_fee_pkr}
              onChange={(e) => setDeliveryForm((prev) => ({ ...prev, flat_fee_pkr: e.target.value }))}
            />
            <Input
              label="Free-delivery threshold (PKR, optional)"
              type="number"
              min="0"
              step="1"
              value={deliveryForm.free_delivery_threshold_pkr === 0 ? '' : deliveryForm.free_delivery_threshold_pkr}
              error={errors.free_delivery_threshold_pkr}
              hint="Leave blank (or 0) to always charge the flat delivery fee."
              onChange={(e) =>
                setDeliveryForm((prev) => ({
                  ...prev,
                  free_delivery_threshold_pkr: e.target.value,
                }))
              }
            />
          </div>

          <Input
            label="Estimated delivery text"
            value={deliveryForm.estimated_days_label}
            error={errors.estimated_days_label}
            onChange={(e) =>
              setDeliveryForm((prev) => ({ ...prev, estimated_days_label: e.target.value }))
            }
            placeholder="3–5 business days across Pakistan"
          />

          <TabFooter
            isDirty={dirty.delivery}
            saving={savingTab === 'delivery'}
            onReset={() => {
              setErrors({});
              setDeliveryForm(saved[SETTING_KEYS.DELIVERY]);
            }}
            onSave={handleSaveDelivery}
          />
        </GlassPanel>
      )}

      {/* Tab 3: Payment */}
      {activeTab === 'payment' && (
        <GlassPanel variant="solid" className="space-y-6 rounded-card p-5 sm:p-6">
          <div>
            <h2 className="font-heading text-lg font-bold text-ink">Payment Methods</h2>
            <p className="mt-1 text-xs text-muted">
              Bank transfer details appear to customers at checkout, on order confirmation, and in WhatsApp payment instructions.
            </p>
          </div>

          <ToggleRow
            id="cod-enabled-toggle"
            label="Cash on Delivery"
            description="Allow customers to pay in cash when their parcel arrives."
            checked={Boolean(paymentForm.cod?.enabled)}
            onChange={(checked) =>
              setPaymentForm((prev) => ({
                ...prev,
                cod: { ...prev.cod, enabled: checked },
              }))
            }
          />

          <div className="space-y-4 border-t border-white/45 pt-5">
            <ToggleRow
              id="bank-enabled-toggle"
              label="Direct Bank Transfer"
              description="Requires bank name, account title, account number, and a valid 24-character Pakistani IBAN."
              checked={Boolean(paymentForm.bank_transfer?.enabled)}
              onChange={(checked) => {
                if (checked && !bankReady) {
                  toast.error('Fill all bank fields with a valid Pakistani IBAN before enabling Bank Transfer.');
                  return;
                }
                setPaymentForm((prev) => ({
                  ...prev,
                  bank_transfer: { ...prev.bank_transfer, enabled: checked },
                }));
              }}
            />

            <div className="rounded-2xl border border-amber-700/35 bg-warning-soft px-4 py-3 text-xs leading-relaxed text-ink">
              These bank details are displayed publicly to customers selecting Bank Transfer at checkout and included in payment confirmation messages. Changed field names are logged for audit without storing account numbers or IBANs in activity logs.
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Bank name"
                value={paymentForm.bank_transfer?.bank_name || ''}
                error={errors['bank_transfer.bank_name']}
                onChange={(e) =>
                  setPaymentForm((prev) => ({
                    ...prev,
                    bank_transfer: { ...prev.bank_transfer, bank_name: e.target.value },
                  }))
                }
                placeholder="e.g. Meezan Bank"
              />
              <Input
                label="Account title"
                value={paymentForm.bank_transfer?.account_title || ''}
                error={errors['bank_transfer.account_title']}
                onChange={(e) =>
                  setPaymentForm((prev) => ({
                    ...prev,
                    bank_transfer: { ...prev.bank_transfer, account_title: e.target.value },
                  }))
                }
                placeholder="e.g. ColorMatic Studio"
              />
              <Input
                label="Account number"
                value={paymentForm.bank_transfer?.account_number || ''}
                error={errors['bank_transfer.account_number']}
                onChange={(e) =>
                  setPaymentForm((prev) => ({
                    ...prev,
                    bank_transfer: { ...prev.bank_transfer, account_number: e.target.value },
                  }))
                }
                placeholder="e.g. 01010101234567"
              />
              <Input
                label="IBAN"
                value={paymentForm.bank_transfer?.iban || ''}
                error={errors['bank_transfer.iban']}
                hint={
                  paymentForm.bank_transfer?.iban
                    ? isValidPakistaniIban(paymentForm.bank_transfer.iban)
                      ? `Valid format (${normalizeIban(paymentForm.bank_transfer.iban)})`
                      : 'Format: PK + 2 digits + 4 letters + 16 digits (24 chars).'
                    : 'Format: PK36 SCBL 0000 0011 2345 6702'
                }
                onChange={(e) =>
                  setPaymentForm((prev) => ({
                    ...prev,
                    bank_transfer: { ...prev.bank_transfer, iban: e.target.value },
                  }))
                }
                placeholder="PK00 XXXX 0000 0000 0000 0000"
              />
            </div>

            <Textarea
              label="Transfer instructions"
              rows={3}
              value={paymentForm.bank_transfer?.instructions || ''}
              error={errors['bank_transfer.instructions']}
              onChange={(e) =>
                setPaymentForm((prev) => ({
                  ...prev,
                  bank_transfer: { ...prev.bank_transfer, instructions: e.target.value },
                }))
              }
              placeholder="Include your order reference and share the transfer receipt on WhatsApp."
            />
          </div>

          <TabFooter
            isDirty={dirty.payment}
            saving={savingTab === 'payment'}
            onReset={() => {
              setErrors({});
              setPaymentForm(saved[SETTING_KEYS.PAYMENT]);
            }}
            onSave={handleSavePayment}
          />
        </GlassPanel>
      )}

      {/* Tab 4: Message Templates */}
      {activeTab === 'templates' && (
        <GlassPanel variant="solid" className="space-y-6 rounded-card p-5 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="font-heading text-lg font-bold text-ink">WhatsApp Message Templates</h2>
              <p className="mt-1 text-xs text-muted">
                Admin-only templates used when generating manual WhatsApp messages for orders and quotations.
              </p>
            </div>
            <Badge variant="neutral">Admin read-only</Badge>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <Select
                  label="Template"
                  wrapperClassName="flex-1"
                  value={selectedTemplateKey}
                  onChange={(e) => setSelectedTemplateKey(e.target.value)}
                >
                  {TEMPLATE_DEFINITIONS.map((def) => (
                    <option key={def.key} value={def.key}>
                      {def.label}
                      {errors[def.key] ? ' (has error)' : ''}
                    </option>
                  ))}
                </Select>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    setTemplatesForm((prev) => ({
                      ...prev,
                      [selectedTemplateKey]: DEFAULT_MESSAGE_TEMPLATES[selectedTemplateKey],
                    }))
                  }
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Reset to default
                </Button>
              </div>

              <p className="text-xs text-muted">{activeTemplateDef.description}</p>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-ink">Allowed placeholders (click to insert)</p>
                <div className="flex flex-wrap gap-1.5">
                  {activeTemplateDef.placeholders.map((token) => (
                    <button
                      key={token}
                      type="button"
                      onClick={() => insertPlaceholder(token)}
                      className="rounded-full border border-white/60 bg-white/55 px-2.5 py-1 text-xs font-medium text-ink transition-colors hover:bg-white/90"
                    >
                      {`{${token}}`}
                    </button>
                  ))}
                </div>
              </div>

              <Textarea
                ref={templateTextareaRef}
                label={`${activeTemplateDef.label} message`}
                rows={12}
                value={templatesForm[selectedTemplateKey] || ''}
                error={
                  activeUnknownPlaceholders.length > 0
                    ? `Unknown placeholder${activeUnknownPlaceholders.length > 1 ? 's' : ''}: ${activeUnknownPlaceholders.join(', ')}`
                    : errors[selectedTemplateKey]
                }
                onChange={(e) =>
                  setTemplatesForm((prev) => ({
                    ...prev,
                    [selectedTemplateKey]: e.target.value,
                  }))
                }
              />
            </div>

            <div className="space-y-2 lg:col-span-5">
              <p className="text-sm font-semibold text-ink">
                Live preview ({selectedTemplateKey === 'quotation' ? 'sample quote' : 'sample order'})
              </p>
              <div className="whitespace-pre-wrap break-words rounded-2xl border border-white/60 bg-white/60 p-4 text-xs leading-relaxed text-ink">
                {templatePreviewText || 'Preview will appear here.'}
              </div>
              <p className="text-[11px] text-muted">
                Preview uses sample data. Messages are always sent manually through WhatsApp.
              </p>
            </div>
          </div>

          <TabFooter
            isDirty={dirty.templates}
            saving={savingTab === 'templates'}
            onReset={() => {
              setErrors({});
              setTemplatesForm(saved[SETTING_KEYS.TEMPLATES]);
            }}
            onSave={handleSaveTemplates}
          />
        </GlassPanel>
      )}

      {/* Tab 5: SEO Defaults */}
      {activeTab === 'seo' && (
        <GlassPanel variant="solid" className="space-y-6 rounded-card p-5 sm:p-6">
          <div>
            <h2 className="font-heading text-lg font-bold text-ink">SEO Defaults</h2>
            <p className="mt-1 text-xs text-muted">
              Used as fallback metadata and social share card defaults across public storefront pages.
            </p>
          </div>

          <Input
            label="Default site title"
            value={seoForm.title_suffix}
            error={errors.title_suffix}
            onChange={(e) => setSeoForm((prev) => ({ ...prev, title_suffix: e.target.value }))}
            placeholder="ColorMatic"
          />

          <div className="space-y-1.5">
            <Textarea
              label="Default meta description"
              rows={3}
              maxLength={160}
              value={seoForm.default_description}
              error={errors.default_description}
              onChange={(e) =>
                setSeoForm((prev) => ({ ...prev, default_description: e.target.value }))
              }
            />
            <p
              className={cn(
                'text-right text-xs',
                (seoForm.default_description || '').length > 150 ? 'text-warning' : 'text-muted'
              )}
            >
              {(seoForm.default_description || '').length} / 160 characters
            </p>
          </div>

          <div className="space-y-2 border-t border-white/45 pt-5">
            <h3 className="font-heading text-sm font-bold text-ink">Default social share image</h3>
            <p className="text-xs text-muted">PNG, JPG, or WebP. Recommended 1200 × 630 px (max 2 MB).</p>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="flex h-28 w-52 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/60 bg-white/75">
                {seoForm.og_image_path ? (
                  <img
                    src={resolveCatalogImageUrl(seoForm.og_image_path)}
                    alt="Social share preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="text-xs font-medium text-muted">Using default image</span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-black/20 bg-white/65 px-4 text-xs font-semibold text-ink transition-colors hover:bg-white/90">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  {uploadingAsset === 'og_image'
                    ? 'Uploading…'
                    : seoForm.og_image_path
                      ? 'Replace image'
                      : 'Upload image'}
                  <input
                    type="file"
                    className="sr-only"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={uploadingAsset === 'og_image'}
                    onChange={(e) => handleAssetUpload(e, 'og_image')}
                  />
                </label>
                {seoForm.og_image_path && (
                  <Button type="button" variant="outline" size="sm" onClick={() => handleRemoveAsset('og_image')}>
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Remove
                  </Button>
                )}
              </div>
            </div>
          </div>

          <TabFooter
            isDirty={dirty.seo}
            saving={savingTab === 'seo'}
            onReset={() => {
              setErrors({});
              setSeoForm(saved[SETTING_KEYS.SEO]);
            }}
            onSave={handleSaveSeo}
          />
        </GlassPanel>
      )}
    </div>
  );
}
