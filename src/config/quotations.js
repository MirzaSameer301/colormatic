import { z } from 'zod';

export const QUOTATION_STATUSES = [
  'new',
  'in_review',
  'quoted',
  'accepted',
  'rejected',
  'expired',
  'converted',
  'cancelled',
];

export const FINAL_QUOTATION_STATUSES = [
  'accepted',
  'approved',
  'rejected',
  'expired',
  'converted',
  'cancelled',
];

export const QUOTATION_STATUS_LABELS = {
  new: 'New',
  in_review: 'In review',
  reviewing: 'In review',
  quoted: 'Quoted',
  accepted: 'Accepted',
  approved: 'Accepted',
  rejected: 'Rejected',
  expired: 'Expired',
  converted: 'Converted',
  cancelled: 'Cancelled',
};

export const QUOTATION_STATUS_BADGE = {
  new: 'warning',
  in_review: 'accent',
  reviewing: 'accent',
  quoted: 'accent',
  accepted: 'success',
  approved: 'success',
  rejected: 'danger',
  expired: 'neutral',
  converted: 'solid',
  cancelled: 'danger',
};

export const ALLOWED_QUOTATION_TRANSITIONS = {
  new: ['in_review', 'cancelled'],
  reviewing: ['in_review', 'quoted', 'cancelled'],
  in_review: ['quoted', 'cancelled'],
  quoted: ['accepted', 'rejected', 'expired', 'cancelled'],
  accepted: [],
  approved: [],
  rejected: [],
  expired: [],
  converted: [],
  cancelled: [],
};

export function isQuotationFinal(status) {
  return FINAL_QUOTATION_STATUSES.includes(String(status || ''));
}

export function getAllowedNextQuotationStatuses(currentStatus) {
  return ALLOWED_QUOTATION_TRANSITIONS[String(currentStatus || '')] || [];
}

export function canTransitionQuotationStatus(fromStatus, toStatus) {
  return getAllowedNextQuotationStatuses(fromStatus).includes(String(toStatus || ''));
}

export function getQuotationStatusLabel(status) {
  return QUOTATION_STATUS_LABELS[status] || String(status || '').replaceAll('_', ' ');
}

export const quotePricingSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().uuid('Invalid line item'),
        quantity: z.coerce
          .number({ invalid_type_error: 'Enter a valid quantity' })
          .int('Quantity must be a whole number')
          .min(1, 'Quantity must be at least 1'),
        unit_price: z.coerce
          .number({ invalid_type_error: 'Enter a valid price' })
          .min(0, 'Unit price cannot be negative'),
      })
    )
    .min(1, 'At least one item is required'),
  delivery_fee: z.coerce
    .number({ invalid_type_error: 'Enter a valid delivery fee' })
    .min(0, 'Delivery fee cannot be negative'),
  valid_until: z.string().trim().optional().or(z.literal('')),
  estimated_turnaround: z.string().trim().max(120, 'Keep turnaround under 120 characters').optional().or(z.literal('')),
  quote_terms: z.string().trim().max(1500, 'Keep terms under 1500 characters').optional().or(z.literal('')),
});

export function computeQuotationTotals(items = [], deliveryFee = 0) {
  const safeDelivery = Math.max(0, Number(deliveryFee) || 0);
  const subtotal = items.reduce((sum, item) => {
    const qty = Math.max(0, Number(item.quantity) || 0);
    const unit = Math.max(0, Number(item.unit_price) || 0);
    return sum + Math.round((qty * unit + Number.EPSILON) * 100) / 100;
  }, 0);
  const roundedSubtotal = Math.round((subtotal + Number.EPSILON) * 100) / 100;
  const total = Math.round((roundedSubtotal + safeDelivery + Number.EPSILON) * 100) / 100;
  return { subtotal: roundedSubtotal, deliveryFee: safeDelivery, total };
}
