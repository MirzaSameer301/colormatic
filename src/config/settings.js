import { z } from 'zod';
import {
  COMMON_ORDER_PLACEHOLDERS,
  DEFAULT_MESSAGE_TEMPLATES,
  QUOTATION_PLACEHOLDERS,
  findUnknownPlaceholders,
  normalizePakistaniWhatsAppNumber,
} from '@/utils/whatsappMessage';

export {
  COMMON_ORDER_PLACEHOLDERS,
  DEFAULT_MESSAGE_TEMPLATES,
  QUOTATION_PLACEHOLDERS,
  findUnknownPlaceholders,
};

export const SETTING_KEYS = {
  STORE_INFO: 'store_info',
  DELIVERY: 'delivery_settings',
  PAYMENT: 'payment_methods',
  SEO: 'seo_defaults',
  TEMPLATES: 'message_templates',
};

export const PUBLIC_SETTING_KEYS = [
  SETTING_KEYS.STORE_INFO,
  SETTING_KEYS.DELIVERY,
  SETTING_KEYS.PAYMENT,
  SETTING_KEYS.SEO,
];

export const PAKISTANI_IBAN_REGEX = /^PK[0-9]{2}[A-Z]{4}[0-9]{16}$/;

export function normalizeIban(value) {
  return String(value || '').replace(/\s+/g, '').toUpperCase();
}

export function isValidPakistaniIban(value) {
  return PAKISTANI_IBAN_REGEX.test(normalizeIban(value));
}

export function isBankTransferConfigured(bankTransfer) {
  if (!bankTransfer) return false;
  return Boolean(
    String(bankTransfer.bank_name || '').trim() &&
    String(bankTransfer.account_title || '').trim() &&
    String(bankTransfer.account_number || '').trim() &&
    isValidPakistaniIban(bankTransfer.iban)
  );
}

export function isSafeHttpUrl(url) {
  const trimmed = String(url || '').trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const DEFAULT_STORE_INFO = {
  name: 'ColorMatic',
  tagline: 'Precision Printing & Custom Branding for Pakistan',
  email: '',
  phone: '',
  whatsapp: '',
  address: '',
  city: '',
  business_hours: '',
  logo_path: '',
  currency: 'PKR',
  social_links: {
    facebook: '',
    instagram: '',
    tiktok: '',
    youtube: '',
  },
};

export const DEFAULT_DELIVERY_SETTINGS = {
  flat_fee_pkr: 350,
  free_delivery_threshold_pkr: 10000,
  estimated_days_label: '3–5 business days across Pakistan',
};

export const DEFAULT_PAYMENT_METHODS = {
  cod: {
    enabled: true,
    label: 'Cash on Delivery',
  },
  bank_transfer: {
    enabled: false,
    configured: false,
    label: 'Direct Bank Transfer',
    bank_name: '',
    account_title: '',
    account_number: '',
    iban: '',
    instructions: '',
  },
};

export const DEFAULT_SEO_DEFAULTS = {
  title_suffix: 'ColorMatic',
  default_description:
    'Custom printing and branding studio in Pakistan for stationery, packaging, apparel, signage, and promotional items.',
  og_image_path: '',
};

export const TEMPLATE_DEFINITIONS = [
  {
    key: 'order_confirmed',
    label: 'Order confirmed',
    description: 'Sent manually when an order is confirmed for design preparation.',
    placeholders: COMMON_ORDER_PLACEHOLDERS,
  },
  {
    key: 'payment_instructions',
    label: 'Payment instructions',
    description: 'Shares Cash on Delivery or verified bank transfer details.',
    placeholders: COMMON_ORDER_PLACEHOLDERS,
  },
  {
    key: 'design_approval',
    label: 'Design approval',
    description: 'Requests customer sign-off on artwork before printing.',
    placeholders: COMMON_ORDER_PLACEHOLDERS,
  },
  {
    key: 'printing',
    label: 'Printing in progress',
    description: 'Notifies customer that production has started.',
    placeholders: COMMON_ORDER_PLACEHOLDERS,
  },
  {
    key: 'dispatched',
    label: 'Dispatched',
    description: 'Notifies customer that the parcel has been dispatched.',
    placeholders: COMMON_ORDER_PLACEHOLDERS,
  },
  {
    key: 'delivered',
    label: 'Delivered',
    description: 'Thanks the customer after delivery.',
    placeholders: COMMON_ORDER_PLACEHOLDERS,
  },
  {
    key: 'cancelled',
    label: 'Cancelled',
    description: 'Explains order cancellation with the recorded reason.',
    placeholders: COMMON_ORDER_PLACEHOLDERS,
  },
  {
    key: 'quotation',
    label: 'Quotation',
    description: 'Shares a custom price quote with validity and turnaround.',
    placeholders: QUOTATION_PLACEHOLDERS,
  },
];

export const TEMPLATE_KEYS = TEMPLATE_DEFINITIONS.map((item) => item.key);

const optionalUrlSchema = z
  .string()
  .trim()
  .refine(isSafeHttpUrl, 'Enter a valid http:// or https:// URL')
  .or(z.literal(''));

export const storeInfoSchema = z.object({
  name: z.string().trim().min(2, 'Store name is required').max(80, 'Keep store name under 80 characters'),
  tagline: z.string().trim().max(160, 'Tagline must be 160 characters or fewer'),
  email: z.string().trim().email('Enter a valid email address').or(z.literal('')),
  phone: z.string().trim().max(40, 'Phone number is too long'),
  whatsapp: z
    .string()
    .trim()
    .refine(
      (val) => !val || Boolean(normalizePakistaniWhatsAppNumber(val)),
      'Enter a valid Pakistani number (e.g. 03001234567 or +92 300 1234567)'
    ),
  address: z.string().trim().max(300, 'Address must be 300 characters or fewer'),
  city: z.string().trim().max(100, 'City must be 100 characters or fewer'),
  business_hours: z.string().trim().max(200, 'Business hours must be 200 characters or fewer'),
  logo_path: z.string().trim(),
  currency: z.string().trim().min(1).default('PKR'),
  social_links: z.object({
    facebook: optionalUrlSchema,
    instagram: optionalUrlSchema,
    tiktok: optionalUrlSchema,
    youtube: optionalUrlSchema,
  }),
});

export const deliverySettingsSchema = z.object({
  flat_fee_pkr: z.coerce
    .number({ invalid_type_error: 'Enter a valid amount' })
    .min(0, 'Delivery fee must be 0 or greater')
    .max(100000, 'Delivery fee looks too high'),
  free_delivery_threshold_pkr: z.union([
    z.literal(''),
    z.null(),
    z.coerce
      .number({ invalid_type_error: 'Enter a valid amount' })
      .min(0, 'Threshold must be 0 or greater')
      .max(10000000, 'Threshold looks too high'),
  ]),
  estimated_days_label: z.string().trim().min(2, 'Estimated delivery text is required').max(120, 'Keep it under 120 characters'),
});

export const paymentMethodsSchema = z
  .object({
    cod: z.object({
      enabled: z.boolean(),
      label: z.string().trim().min(2, 'Label is required').max(60),
    }),
    bank_transfer: z.object({
      enabled: z.boolean(),
      configured: z.boolean().optional(),
      label: z.string().trim().min(2, 'Label is required').max(60),
      bank_name: z.string().trim().max(100),
      account_title: z.string().trim().max(120),
      account_number: z.string().trim().max(40),
      iban: z.string().trim().max(40),
      instructions: z.string().trim().max(600, 'Keep instructions under 600 characters'),
    }),
  })
  .superRefine((data, ctx) => {
    const bank = data.bank_transfer;
    const anyBankFilled = Boolean(bank.bank_name || bank.account_title || bank.account_number || bank.iban);

    if (bank.iban && !isValidPakistaniIban(bank.iban)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['bank_transfer', 'iban'],
        message: 'Invalid Pakistani IBAN (format: PK + 2 digits + 4 letters + 16 digits, 24 chars).',
      });
    }

    if (bank.enabled) {
      if (!bank.bank_name) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['bank_transfer', 'bank_name'],
          message: 'Bank name is required to enable bank transfer.',
        });
      }
      if (!bank.account_title) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['bank_transfer', 'account_title'],
          message: 'Account title is required to enable bank transfer.',
        });
      }
      if (!bank.account_number) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['bank_transfer', 'account_number'],
          message: 'Account number is required to enable bank transfer.',
        });
      }
      if (!bank.iban) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['bank_transfer', 'iban'],
          message: 'IBAN is required to enable bank transfer.',
        });
      }
    } else if (anyBankFilled && bank.iban && !isValidPakistaniIban(bank.iban)) {
      // Already handled above
    }
  });

export const messageTemplatesSchema = z.object(
  Object.fromEntries(
    TEMPLATE_DEFINITIONS.map((def) => [
      def.key,
      z
        .string()
        .trim()
        .min(10, 'Template message is too short')
        .max(2500, 'Template message must be 2500 characters or fewer')
        .superRefine((value, ctx) => {
          const unknown = findUnknownPlaceholders(value, def.placeholders);
          if (unknown.length > 0) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: `Unknown placeholder${unknown.length > 1 ? 's' : ''}: ${unknown.join(', ')}`,
            });
          }
        }),
    ])
  )
);

export const seoDefaultsSchema = z.object({
  title_suffix: z.string().trim().min(2, 'Site title is required').max(70, 'Keep site title under 70 characters'),
  default_description: z
    .string()
    .trim()
    .max(160, 'Meta description must be 160 characters or fewer'),
  og_image_path: z.string().trim(),
});

export function mergeWithDefaults(settingsMap = {}) {
  const rawStore = settingsMap[SETTING_KEYS.STORE_INFO] || {};
  const rawDelivery = settingsMap[SETTING_KEYS.DELIVERY] || {};
  const rawPayment = settingsMap[SETTING_KEYS.PAYMENT] || {};
  const rawSeo = settingsMap[SETTING_KEYS.SEO] || {};
  const rawTemplates = settingsMap[SETTING_KEYS.TEMPLATES] || {};

  return {
    [SETTING_KEYS.STORE_INFO]: {
      ...DEFAULT_STORE_INFO,
      ...rawStore,
      social_links: {
        ...DEFAULT_STORE_INFO.social_links,
        ...(rawStore.social_links || {}),
      },
    },
    [SETTING_KEYS.DELIVERY]: {
      ...DEFAULT_DELIVERY_SETTINGS,
      ...rawDelivery,
    },
    [SETTING_KEYS.PAYMENT]: {
      cod: {
        ...DEFAULT_PAYMENT_METHODS.cod,
        ...(rawPayment.cod || {}),
      },
      bank_transfer: {
        ...DEFAULT_PAYMENT_METHODS.bank_transfer,
        ...(rawPayment.bank_transfer || {}),
      },
    },
    [SETTING_KEYS.SEO]: {
      ...DEFAULT_SEO_DEFAULTS,
      ...rawSeo,
    },
    [SETTING_KEYS.TEMPLATES]: {
      ...DEFAULT_MESSAGE_TEMPLATES,
      ...Object.fromEntries(
        Object.entries(rawTemplates).filter(([, val]) => typeof val === 'string' && val.trim().length > 0)
      ),
    },
  };
}

export function getSettingsCompleteness(settings) {
  const merged = mergeWithDefaults(settings);
  const store = merged[SETTING_KEYS.STORE_INFO];
  const payment = merged[SETTING_KEYS.PAYMENT];
  const missing = [];

  if (!String(store.phone || '').trim()) {
    missing.push({ field: 'phone', label: 'Phone number', tab: 'store' });
  }
  if (!normalizePakistaniWhatsAppNumber(store.whatsapp)) {
    missing.push({ field: 'whatsapp', label: 'Valid WhatsApp number', tab: 'store' });
  }
  if (!String(store.email || '').trim()) {
    missing.push({ field: 'email', label: 'Email address', tab: 'store' });
  }
  if (!String(store.address || '').trim()) {
    missing.push({ field: 'address', label: 'Studio address', tab: 'store' });
  }

  const codEnabled = Boolean(payment.cod?.enabled);
  const bankEnabled = Boolean(payment.bank_transfer?.enabled && isBankTransferConfigured(payment.bank_transfer));
  if (!codEnabled && !bankEnabled) {
    missing.push({ field: 'payment', label: 'At least one configured payment method', tab: 'payment' });
  } else if (payment.bank_transfer?.enabled && !isBankTransferConfigured(payment.bank_transfer)) {
    missing.push({ field: 'bank_transfer', label: 'Complete bank transfer details', tab: 'payment' });
  }

  return missing;
}

/**
 * Returns only the field names that changed between two plain JSON objects.
 * Never returns field values so sensitive data (such as bank details) is never logged.
 */
export function getChangedFieldNames(prev = {}, next = {}, prefix = '') {
  const keys = new Set([...Object.keys(prev || {}), ...Object.keys(next || {})]);
  const changed = [];

  for (const key of keys) {
    const path = prefix ? `${prefix}.${key}` : key;
    const prevVal = prev?.[key];
    const nextVal = next?.[key];
    const bothPlainObjects =
      prevVal &&
      nextVal &&
      typeof prevVal === 'object' &&
      typeof nextVal === 'object' &&
      !Array.isArray(prevVal) &&
      !Array.isArray(nextVal);

    if (bothPlainObjects) {
      changed.push(...getChangedFieldNames(prevVal, nextVal, path));
    } else if (JSON.stringify(prevVal) !== JSON.stringify(nextVal)) {
      changed.push(path);
    }
  }

  return changed;
}

export const SAMPLE_ORDER_PREVIEW = {
  customer_name: 'Aisha Khan',
  order_number: 'CM-2026-0042',
  order_status: 'design_approval',
  payment_method: 'bank_transfer',
  city: 'Islamabad',
  delivery_address: 'House 12, Street 4, F-7/2, Islamabad',
  total_amount: 4850,
};

export const SAMPLE_ORDER_ITEMS_PREVIEW = [
  {
    product_name_snapshot: 'Matte Business Cards',
    quantity: 500,
    customization_snapshot: {
      finish: { label: 'Finish', value: 'Matte Lamination' },
      sides: { label: 'Printing', value: 'Double Sided' },
    },
  },
];

export const SAMPLE_QUOTATION_PREVIEW = {
  quote_number: 'QT-2026-0019',
  customer_name: 'Bilal Ahmed',
  delivery_fee: 450,
  proposed_total: 18450,
  valid_until: '2026-12-31',
  estimated_turnaround: '7–10 business days',
};

export const SAMPLE_QUOTATION_ITEMS_PREVIEW = [
  {
    product_name_snapshot: 'Custom Rigid Magnetic Boxes',
    quantity: 200,
    customization_snapshot: {
      dimensions: { label: 'Dimensions', value: '10 × 8 × 3 in' },
      finish: { label: 'Finish', value: 'Gold Foil Stamping' },
    },
  },
];
