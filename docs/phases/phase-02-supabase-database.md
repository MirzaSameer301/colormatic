# Phase 2: Supabase Database, Storage & RLS Security

**Project:** ColorMatic  
**Supabase Project Ref:** `mfzubdxxdisfkgylysrn`  
**Status:** SQL migrations authored & verified locally (not yet executed against live DB — see Setup Steps below)  
**Date:** 2026-12-19  

---

## Objective

Create reviewed, normalized, production-grade PostgreSQL SQL migrations covering all 14 tables, relationships, constraints, indexes, timestamps, storage buckets (with private customer artwork), and default-deny Row Level Security (RLS) policies — without building frontend CRUD yet.

## Project Links

- **Supabase Dashboard:** https://supabase.com/dashboard/project/mfzubdxxdisfkgylysrn
- **SQL Editor:** https://supabase.com/dashboard/project/mfzubdxxdisfkgylysrn/sql/new
- **Storage Buckets:** https://supabase.com/dashboard/project/mfzubdxxdisfkgylysrn/storage/buckets
- **Authentication Users:** https://supabase.com/dashboard/project/mfzubdxxdisfkgylysrn/auth/users

## Migration Files (`supabase/migrations/`)

Run strictly in filename order:

1. `20261219000100_extensions_and_helpers.sql` — `pgcrypto`, `pg_trgm`, 10 domain enums, `set_updated_at()`, `order_number_seq`/`quote_number_seq`, `CM-YYYY-XXXX` and `QT-YYYY-XXXX` generators.
2. `20261219000200_core_tables.sql` — All 14 normalized tables, UUID PKs, `NUMERIC(12,2)` PKR monetary fields, FK cascade/restrict rules, `CHECK` constraints, GIN trigram search indexes, partial unique indexes (1 primary image & 1 default variant per product), `handle_new_user()` profile trigger, and `log_order_status_change()` order audit trigger.
3. `20261219000300_rls_and_security.sql` — Non-recursive `public.is_admin()` helper (`SECURITY DEFINER`), `prevent_non_admin_role_change()` privilege-escalation guard, RLS enabled on all 14 tables, defense-in-depth `REVOKE` statements against `anon`, and explicit policies per table.
4. `20261219000400_storage_buckets.sql` — Creates `catalog-media` (public, 5 MB, image MIME types) and `customer-artwork` (**private**, 25 MB, print/PDF/image/AI/EPS/ZIP MIME types) with strict storage RLS policies.
5. `20261219000500_default_site_settings.sql` — Idempotent non-secret baseline config (`store_info`, `delivery_settings`, `payment_methods`, `seo_defaults`, `whatsapp_settings`).

Read-only verification script:
- `supabase/verify_phase2.sql`

## Security Summary

| Table Group | `anon` (Public) | `authenticated` Non-Admin | `admin` (`is_admin()`) |
| --- | --- | --- | --- |
| `categories`, `products`, `product_images`, `product_variants`, `product_customization_options` | `SELECT` active items only | `SELECT` active items only | Full CRUD |
| `site_settings` | `SELECT` where `is_public = true` | `SELECT` where `is_public = true` | Full CRUD |
| `profiles` | None (`REVOKE` + RLS) | Read/update own (`role`/`is_active` locked by trigger) | Read/update all |
| `orders`, `order_items`, `quotations`, `quotation_items` | **None** | **None** | Read/controlled update (inserts via Edge Functions in Phase 5) |
| `order_status_history` | **None** | **None** | Read/insert (append-only) |
| `notification_logs` | **None** | **None** | Read only (written by Edge Functions in Phase 9) |
| `admin_activity_logs` | **None** | **None** | Read/insert own (append-only) |

| Storage Bucket | Public? | Max Size | Access |
| --- | --- | --- | --- |
| `catalog-media` | Yes | 5 MB | Public read; admin upload/update/delete |
| `customer-artwork` | **No (Private)** | 25 MB | Admin only via RLS; customer uploads via server-signed URLs in Phase 4/5 |

## Client Connection Change

- Updated `src/lib/supabase.js` and `.env.example` to support Supabase's `VITE_SUPABASE_PUBLISHABLE_KEY` (with fallback to `VITE_SUPABASE_ANON_KEY`).
- Created local `.env` (**gitignored — never committed**).
- Never add `SUPABASE_SERVICE_ROLE_KEY` to `.env` or any `VITE_*` variable.

## Setup Instructions (Manual — Run in Supabase SQL Editor)

1. Open [SQL Editor](https://supabase.com/dashboard/project/mfzubdxxdisfkgylysrn/sql/new).
2. Run each migration file in order:
   - `20261219000100_extensions_and_helpers.sql`
   - `20261219000200_core_tables.sql`
   - `20261219000300_rls_and_security.sql`
   - `20261219000400_storage_buckets.sql`
   - `20261219000500_default_site_settings.sql`
3. Run `supabase/verify_phase2.sql` and confirm:
   - All 14 tables appear with `rls_enabled = true`.
   - `customer-artwork` shows `public = false`.
   - All `anon_*` privilege checks return `false`.
4. **Promote your first admin user** (after creating your account in Authentication → Users):
   ```sql
   UPDATE public.profiles
   SET role = 'admin', is_active = true
   WHERE id = (SELECT id FROM auth.users WHERE email = 'your-admin-email@example.com');
   ```
5. **Recommended Auth setting:** In Supabase Dashboard → Authentication → Sign In / Providers, restrict public sign-ups until customer accounts are needed (all sign-ups default safely to `role = 'customer'`).

## Scope Check

- No frontend CRUD built.
- Do **not** begin Phase 3 until explicitly approved by the project owner.
