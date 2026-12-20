-- =============================================================================
-- ColorMatic — Slice 2 Migration Part 1: Expand quotation_status Enum
-- =============================================================================
-- Split from 20261220000200_slice2_quotations.sql so PostgreSQL commits these
-- new enum values before later migration statements reference them.

ALTER TYPE public.quotation_status ADD VALUE IF NOT EXISTS 'in_review';
ALTER TYPE public.quotation_status ADD VALUE IF NOT EXISTS 'accepted';
ALTER TYPE public.quotation_status ADD VALUE IF NOT EXISTS 'expired';
ALTER TYPE public.quotation_status ADD VALUE IF NOT EXISTS 'cancelled';
