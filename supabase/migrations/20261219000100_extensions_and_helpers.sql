-- =============================================================================
-- ColorMatic — Phase 2 Migration 01: Extensions, Enums, Sequences & Helpers
-- =============================================================================
-- Safe to run on a fresh Supabase PostgreSQL project.
-- Uses public schema explicitly and avoids exposing any secrets.

-- Extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- -----------------------------------------------------------------------------
-- Validated domain enums
-- -----------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.user_role AS ENUM ('customer', 'admin');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'pricing_mode' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.pricing_mode AS ENUM ('fixed', 'quotation');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'availability_status' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.availability_status AS ENUM ('in_stock', 'made_to_order', 'out_of_stock');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'customization_input_type' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.customization_input_type AS ENUM (
      'select',
      'radio',
      'swatch',
      'checkbox',
      'dimensions',
      'number',
      'text',
      'textarea',
      'file'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'customization_scope' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.customization_scope AS ENUM ('fixed', 'quotation', 'both');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_method' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.payment_method AS ENUM ('cod', 'bank_transfer');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_status' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.payment_status AS ENUM ('pending', 'awaiting_verification', 'confirmed', 'refunded');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'order_status' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.order_status AS ENUM (
      'order_placed',
      'design_preparation',
      'design_approval',
      'payment_confirmed',
      'printing_in_progress',
      'quality_check',
      'dispatched',
      'delivered',
      'cancelled'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'quotation_status' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.quotation_status AS ENUM (
      'new',
      'reviewing',
      'quoted',
      'approved',
      'rejected',
      'converted'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'notification_status' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.notification_status AS ENUM ('queued', 'sent', 'delivered', 'failed');
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- Timestamp trigger function
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- Human-readable reference number generators
-- -----------------------------------------------------------------------------
CREATE SEQUENCE IF NOT EXISTS public.order_number_seq START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS public.quote_number_seq START WITH 1 INCREMENT BY 1;

CREATE OR REPLACE FUNCTION public.generate_order_number()
RETURNS TEXT
LANGUAGE sql
VOLATILE
SET search_path = public
AS $$
  SELECT 'CM-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.order_number_seq')::text, 4, '0');
$$;

CREATE OR REPLACE FUNCTION public.generate_quote_number()
RETURNS TEXT
LANGUAGE sql
VOLATILE
SET search_path = public
AS $$
  SELECT 'QT-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.quote_number_seq')::text, 4, '0');
$$;
