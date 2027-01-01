import { ROUTE_PATHS } from '@/routes/routePaths';

export const CUSTOMER_NAV_LINKS = [
  { label: 'Products', to: ROUTE_PATHS.PRODUCTS },
  { label: 'About', to: ROUTE_PATHS.ABOUT },
  { label: 'FAQ', to: ROUTE_PATHS.FAQ },
  { label: 'Contact', to: ROUTE_PATHS.CONTACT },
];

export const FOOTER_LINKS = {
  shop: [
    { label: 'All Products', to: ROUTE_PATHS.PRODUCTS },
    { label: 'Cart', to: ROUTE_PATHS.CART },
    { label: 'Checkout', to: ROUTE_PATHS.CHECKOUT },
  ],
  company: [
    { label: 'About ColorMatic', to: ROUTE_PATHS.ABOUT },
    { label: 'Contact', to: ROUTE_PATHS.CONTACT },
    { label: 'FAQ', to: ROUTE_PATHS.FAQ },
  ],
  legal: [
    { label: 'Privacy Policy', to: ROUTE_PATHS.PRIVACY },
    { label: 'Terms & Conditions', to: ROUTE_PATHS.TERMS },
  ],
};

export const ADMIN_NAV_LINKS = [
  { label: 'Dashboard', to: ROUTE_PATHS.ADMIN_DASHBOARD, icon: 'LayoutDashboard' },
  { label: 'Categories', to: ROUTE_PATHS.ADMIN_CATEGORIES, icon: 'FolderTree' },
  { label: 'Products', to: ROUTE_PATHS.ADMIN_PRODUCTS, icon: 'Package' },
  { label: 'Orders', to: ROUTE_PATHS.ADMIN_ORDERS, icon: 'ShoppingBag' },
  { label: 'Quotations', to: ROUTE_PATHS.ADMIN_QUOTATIONS, icon: 'FileText' },
  { label: 'Reviews', to: ROUTE_PATHS.ADMIN_REVIEWS, icon: 'Star' },
  { label: 'Settings', to: ROUTE_PATHS.ADMIN_SETTINGS, icon: 'Settings' },
];
