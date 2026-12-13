-- ============================================================================
-- GEBETA DEVELOPMENT / DEMONSTRATION SEED SCRIPT (DO NOT USE AS PRODUCTION DATA)
-- ============================================================================
-- Run this ONLY in a local or staging Supabase project AFTER creating test
-- auth users in Supabase Auth and replacing the UUID placeholders below.
-- GEBETA never ships fabricated production listings, partners, or match stats.
-- ============================================================================

-- Example usage after creating auth users:
-- 1. Replace :DEMO_OWNER_ID, :DEMO_ORGANIZER_ID, :DEMO_ADMIN_ID with real auth.users UUIDs.
-- 2. Uncomment the INSERT statements below to test workflows locally.

/*
INSERT INTO public.gaming_zones (
  owner_id, slug, name, description, city, subcity_area, address,
  latitude, longitude, operating_hours, pricing_summary, pricing_verified,
  verification_status, is_active
) VALUES (
  '00000000-0000-0000-0000-000000000001',
  'demo-addis-arena',
  '[DEMO] Addis Sample Gaming Zone',
  'Demonstration gaming zone record for local development testing only.',
  'Addis Ababa',
  'Bole',
  'Sample Street, Bole (Development Record)',
  9.0054,
  38.7636,
  '{"mon_fri": "10:00 - 22:00", "sat_sun": "10:00 - 23:00"}'::jsonb,
  'Contact facility for current rates (Demo)',
  false,
  'pending',
  true
);
*/
