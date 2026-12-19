export const PRICING_MODES = {
  FIXED: 'fixed',
  QUOTATION: 'quotation',
};

export const PAYMENT_METHODS = [
  {
    id: 'cod',
    label: 'Cash on Delivery',
    description: 'Pay in cash when your printed order arrives.',
  },
  {
    id: 'bank_transfer',
    label: 'Direct Bank Transfer',
    description: 'Transfer to our business account and share the payment reference.',
  },
];

export const ORDER_STATUSES = [
  { key: 'order_placed', label: 'Order Placed', step: 1 },
  { key: 'design_preparation', label: 'Design Preparation', step: 2 },
  { key: 'design_approval', label: 'Design Approval', step: 3 },
  { key: 'payment_confirmed', label: 'Payment Confirmed', step: 4 },
  { key: 'printing_in_progress', label: 'Printing in Progress', step: 5 },
  { key: 'quality_check', label: 'Quality Check', step: 6 },
  { key: 'dispatched', label: 'Dispatched', step: 7 },
  { key: 'delivered', label: 'Delivered', step: 8 },
  { key: 'cancelled', label: 'Cancelled', step: null },
];

export const QUOTATION_STATUSES = [
  { key: 'new', label: 'New' },
  { key: 'reviewing', label: 'Reviewing' },
  { key: 'quoted', label: 'Quoted' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'converted', label: 'Converted to Order' },
];

export const RESPONSIVE_BREAKPOINTS = [320, 375, 425, 768, 1024, 1366, 1920];
