export const ROUTE_PATHS = {
  HOME: '/',
  PRODUCTS: '/products',
  PRODUCT_DETAIL: '/products/:slug',
  CATEGORY: '/category/:slug',
  CART: '/cart',
  CHECKOUT: '/checkout',
  ORDER_SUCCESS: '/order-success',
  CONTACT: '/contact',
  ABOUT: '/about',
  FAQ: '/faq',
  PRIVACY: '/privacy-policy',
  TERMS: '/terms',

  ADMIN_ROOT: '/admin',
  ADMIN_LOGIN: '/admin/login',
  ADMIN_UNAUTHORIZED: '/admin/unauthorized',
  ADMIN_DASHBOARD: '/admin/dashboard',
  ADMIN_CATEGORIES: '/admin/categories',
  ADMIN_PRODUCTS: '/admin/products',
  ADMIN_PRODUCT_NEW: '/admin/products/new',
  ADMIN_PRODUCT_EDIT: '/admin/products/:id/edit',
  ADMIN_ORDERS: '/admin/orders',
  ADMIN_ORDER_DETAIL: '/admin/orders/:id',
  ADMIN_QUOTATIONS: '/admin/quotations',
  ADMIN_QUOTATION_DETAIL: '/admin/quotations/:id',
  ADMIN_REVIEWS: '/admin/reviews',
  ADMIN_SETTINGS: '/admin/settings',
};

export function getProductPath(slug) {
  return `/products/${slug}`;
}

export function getCategoryPath(slug) {
  return `/category/${slug}`;
}

export function getAdminOrderPath(id) {
  return `/admin/orders/${id}`;
}

export function getAdminQuotationPath(id) {
  return `/admin/quotations/${id}`;
}

export function getAdminProductEditPath(id) {
  return `/admin/products/${id}/edit`;
}
