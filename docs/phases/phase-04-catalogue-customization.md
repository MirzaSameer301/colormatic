# Phase 4: Product Catalogue, Category Pages & Customization Engine

**Project:** ColorMatic  
**Status:** Completed  
**Date:** 2026-12-19  

---

## Objective

Build the full product catalogue (`/products`), category pages (`/category/:slug`), and individual product detail pages (`/products/:slug`) supporting desktop sidebar filters, mobile filter drawer, debounced search, sorting, pagination, image galleries, variants, MOQ/step quantities, private artwork upload UI, dynamic PKR pricing, and hybrid fixed-price vs quotation-required workflows. No checkout logic included in this phase.

## Key Additions

- **Catalogue Components:**
  - `src/features/products/FilterSidebar.jsx` — reusable desktop sidebar & mobile drawer filter controls (categories, pricing type, availability, min/max PKR price, reset)
  - `src/features/products/ProductGallery.jsx` — multi-image gallery with accessible thumbnail switching
  - `src/features/products/CustomizationEngine.jsx` — database-driven option renderer (`select`, `radio`, `swatch`, `checkbox`, `dimensions`, `number`, `text`, `textarea`)
  - `src/features/products/ArtworkUploader.jsx` — client-side file validation (max 25 MB, PDF/AI/EPS/PNG/JPG/WebP/SVG/ZIP) wired to server-issued signed upload URLs (`create-artwork-upload-url` Edge Function)
- **Quotation Workflow:**
  - `src/features/quotations/QuotationRequestForm.jsx` — RHF + Zod validated quotation form for `pricing_mode === 'quotation'` products (never forced through checkout)
  - `src/services/quotationService.js` — calls `submit-quotation` Edge Function without direct browser DB writes
- **Pages & Routing:**
  - `src/pages/ProductsPage.jsx` — shared `/products` and `/category/:slug` page with URL-synced debounced search, sort, filters, pagination, and `BreadcrumbList` JSON-LD
  - `src/pages/ProductDetailPage.jsx` — dynamic pricing preview, bulk tiers, variant selector, MOQ/step controls, specs table, related products, `Product` + `BreadcrumbList` JSON-LD
  - Updated `src/routes/AppRoutes.jsx`

## Verification

- `npm run lint` — passed (0 errors, 0 warnings)
- `npm run build` — passed
- Scope check: checkout and cart mutations deferred strictly to Phase 5.
