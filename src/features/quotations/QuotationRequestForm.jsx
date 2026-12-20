import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, MessageCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button, Input, Textarea } from '@/components/ui';
import { ArtworkUploader } from '@/features/products/ArtworkUploader';
import { CustomizationEngine } from '@/features/products/CustomizationEngine';
import { submitQuotation } from '@/services/quotationService';
import { useStoreSettings } from '@/hooks/useStoreSettings';

const buildSchema = (minQty) =>
  z.object({
    customer_name: z.string().trim().min(2, 'Please enter your full name'),
    company_name: z.string().trim().optional(),
    phone: z.string().trim().min(7, 'Enter a valid phone number'),
    whatsapp: z.string().trim().optional(),
    email: z.string().trim().email('Enter a valid email').or(z.literal('')).optional(),
    city: z.string().trim().min(2, 'Enter your city'),
    dimensions: z.string().trim().optional(),
    material: z.string().trim().optional(),
    finishing: z.string().trim().optional(),
    printing_requirements: z.string().trim().optional(),
    quantity: z.coerce
      .number()
      .int('Quantity must be a whole number')
      .min(minQty, `Minimum order quantity is ${minQty}`),
    notes: z.string().trim().optional(),
    website: z.string().optional(),
  });

export function QuotationRequestForm({ product }) {
  const { storeInfo, buildWhatsAppLink } = useStoreSettings();
  const minQty = Math.max(1, Number(product?.min_order_quantity) || 1);
  const [customValues, setCustomValues] = useState({});
  const [customErrors, setCustomErrors] = useState({});
  const [artwork, setArtwork] = useState(null);
  const [submitError, setSubmitError] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(buildSchema(minQty)),
    defaultValues: {
      customer_name: '',
      company_name: '',
      phone: '',
      whatsapp: '',
      email: '',
      city: '',
      dimensions: '',
      material: '',
      finishing: '',
      printing_requirements: '',
      quantity: minQty,
      notes: '',
      website: '',
    },
  });

  const watchedQty = watch('quantity');

  const handleCustomChange = (key, val) => {
    setCustomValues((prev) => ({ ...prev, [key]: val }));
    setCustomErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const onSubmit = async (values) => {
    setSubmitError('');

    const requiredOptions = (product.product_customization_options || []).filter(
      (opt) => (opt.applies_to === 'both' || opt.applies_to === 'quotation') && opt.is_required
    );
    const nextErrors = {};
    for (const opt of requiredOptions) {
      const val = customValues[opt.option_key];
      if (val === undefined || val === null || val === '') {
        nextErrors[opt.option_key] = `${opt.label} is required`;
      }
    }
    if (Object.keys(nextErrors).length > 0) {
      setCustomErrors(nextErrors);
      toast.error('Please complete the required customization fields.');
      return;
    }

    try {
      const result = await submitQuotation({
        customer_name: values.customer_name,
        company_name: values.company_name || null,
        phone: values.phone,
        whatsapp: values.whatsapp || values.phone,
        email: values.email || null,
        city: values.city,
        notes: values.notes || null,
        website: values.website || '',
        items: [
          {
            product_id: product.id,
            product_name_snapshot: product.name,
            dimensions: values.dimensions || customValues.box_dimensions || customValues.sign_dimensions || null,
            material: values.material || customValues.board_material || null,
            finishing: values.finishing || null,
            printing_requirements: values.printing_requirements || null,
            quantity: values.quantity,
            customization_snapshot: customValues,
            artwork_path: artwork?.path || null,
          },
        ],
      });

      setConfirmation(result);
      toast.success(`Quotation request ${result.quoteNumber} received.`);
    } catch (err) {
      setSubmitError(err?.message || 'Unable to submit quotation.');
      toast.error('Quotation submission could not be completed.');
    }
  };

  if (confirmation) {
    return (
      <div className="rounded-card border border-success/30 bg-success-soft p-6">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden="true" />
          <div>
            <h3 className="font-heading text-lg font-bold text-ink">
              Quotation Request Submitted
            </h3>
            <p className="mt-1 text-sm text-ink/80">
              Reference number: <strong>{confirmation.quoteNumber}</strong>. Our print team will
              review your specs and respond with a tailored PKR quotation.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const whatsappSummary = buildWhatsAppLink(
    `Assalam-o-Alaikum ${storeInfo.name || 'team'}! I need a custom quote for *${product.name}* (SKU: ${product.sku}), approx quantity: ${watchedQty || minQty}.`
  );

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <div aria-hidden="true" className="hidden">
        <label htmlFor="quote-website">Website</label>
        <input id="quote-website" type="text" tabIndex={-1} autoComplete="off" {...register('website')} />
      </div>

      <div className="rounded-control border border-amber-700/30 bg-warning-soft px-4 py-3 text-xs leading-relaxed text-ink">
        This product requires custom pricing based on dimensions, materials, and quantity. It is
        submitted as a quotation request instead of standard checkout.
      </div>

      <CustomizationEngine
        options={product.product_customization_options || []}
        scope="quotation"
        values={customValues}
        onChange={handleCustomChange}
        errors={customErrors}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          type="number"
          min={minQty}
          step={product.quantity_step || 1}
          label="Quantity"
          required
          hint={`Minimum ${minQty} units`}
          error={errors.quantity?.message}
          {...register('quantity')}
        />
        <Input
          label="Dimensions (Optional)"
          placeholder="e.g. 12 × 8 × 4 in or 4 × 2 ft"
          error={errors.dimensions?.message}
          {...register('dimensions')}
        />
        <Input
          label="Preferred Material"
          placeholder="e.g. Kraft 350gsm, Cast Acrylic"
          error={errors.material?.message}
          {...register('material')}
        />
        <Input
          label="Finishing"
          placeholder="e.g. Matte lamination, Foil, LED"
          error={errors.finishing?.message}
          {...register('finishing')}
        />
      </div>

      <Textarea
        label="Printing Requirements"
        rows={2}
        placeholder="Single/double sided, colors, numbering, installation, etc."
        {...register('printing_requirements')}
      />

      <ArtworkUploader
        label="Reference Artwork / Logo (Optional)"
        scope="quotation"
        value={artwork}
        onChange={setArtwork}
      />

      <div className="border-t border-border pt-5">
        <h3 className="mb-4 font-heading text-sm font-bold uppercase tracking-wider text-muted">
          Contact Details
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Full Name"
            required
            error={errors.customer_name?.message}
            {...register('customer_name')}
          />
          <Input
            label="Company Name"
            placeholder="Optional"
            error={errors.company_name?.message}
            {...register('company_name')}
          />
          <Input
            label="Phone Number"
            required
            placeholder="03XX-XXXXXXX"
            error={errors.phone?.message}
            {...register('phone')}
          />
          <Input
            label="WhatsApp Number"
            placeholder="Optional (defaults to phone)"
            error={errors.whatsapp?.message}
            {...register('whatsapp')}
          />
          <Input
            label="Email"
            type="email"
            placeholder="Optional"
            error={errors.email?.message}
            {...register('email')}
          />
          <Input
            label="City"
            required
            placeholder="e.g. Islamabad, Lahore, Karachi"
            error={errors.city?.message}
            {...register('city')}
          />
        </div>
        <div className="mt-4">
          <Textarea
            label="Additional Notes"
            rows={2}
            placeholder="Target delivery date or special instructions…"
            {...register('notes')}
          />
        </div>
      </div>

      {submitError && (
        <div
          role="alert"
          className="rounded-control border border-danger/30 bg-danger-soft px-4 py-3 text-xs font-medium text-danger"
        >
          {submitError}
        </div>
      )}

      <div className="flex flex-col gap-2.5 sm:flex-row">
        <Button type="submit" size="lg" loading={isSubmitting} className="flex-1">
          Submit Quotation Request
        </Button>
        {whatsappSummary && (
          <a
            href={whatsappSummary}
            target="_blank"
            rel="noopener noreferrer"
            className="sm:w-auto"
          >
            <Button type="button" variant="outline" size="lg" className="w-full">
              <MessageCircle className="h-4 w-4 text-success" />
              Ask on WhatsApp
            </Button>
          </a>
        )}
      </div>
    </form>
  );
}
