-- ============================================================================
-- GEBETA DEMONSTRATION / SAMPLE DATA SEED FOR SUPABASE
-- ============================================================================
-- Run this in Supabase SQL Editor AFTER signing up at least 1 account on your site.
-- All sample records use slugs starting with 'demo-' and '[DEMO]' labels so they
-- can be easily identified and removed before your real production launch.
-- ============================================================================

DO $$
DECLARE
  v_user_id uuid;
  v_email text;
  v_zone1_id uuid;
  v_zone2_id uuid;
  v_org_id uuid;
  v_comm_id uuid;
  v_dev_id uuid;
  v_tourn_id uuid;
BEGIN
  -- 1. Pick the first registered user in auth.users
  SELECT id, email INTO v_user_id, v_email
  FROM auth.users
  ORDER BY created_at ASC
  LIMIT 1;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'No user found in auth.users. Sign up 1 account on /register first, then re-run this script.';
  END IF;

  -- Ensure profile exists and promote to admin so you can inspect all dashboards
  INSERT INTO public.profiles (id, username, display_name, role, city)
  VALUES (
    v_user_id,
    'gebeta_admin_' || substr(replace(v_user_id::text, '-', ''), 1, 5),
    COALESCE(split_part(v_email, '@', 1), 'GEBETA Admin'),
    'admin',
    'Addis Ababa'
  )
  ON CONFLICT (id) DO UPDATE SET role = 'admin';

  -- 2. Sample Gaming Zones (2 verified + 1 pending for Admin review)
  INSERT INTO public.gaming_zones (
    owner_id, slug, name, description, city, subcity_area, address,
    latitude, longitude, contact_phone, operating_hours, pricing_summary,
    pricing_verified, verification_status, verified_by, verified_at, is_active
  ) VALUES
  (
    v_user_id,
    'demo-bole-gaming-hub',
    '[DEMO] Bole Gaming Hub',
    'Sample gaming lounge record for testing GEBETA discovery, OpenStreetMap pins, and booking requests.',
    'Addis Ababa',
    'Bole',
    'Sample Street 12, Bole (Demo)',
    9.0054,
    38.7636,
    '+251 900 000 001',
    '{"weekdays": "10:00 - 22:00", "weekends": "09:00 - 23:00"}'::jsonb,
    'Sample demo rate — confirm with facility',
    false,
    'verified',
    v_user_id,
    now(),
    true
  ),
  (
    v_user_id,
    'demo-adama-esports-lounge',
    '[DEMO] Adama Esports Lounge',
    'Sample regional console & fighting-game venue in Adama for testing city filters.',
    'Adama',
    'Center',
    'Sample Avenue 4, Adama (Demo)',
    8.5400,
    39.2700,
    '+251 900 000 002',
    '{"weekdays": "11:00 - 21:00", "weekends": "10:00 - 22:00"}'::jsonb,
    'Sample demo rate',
    true,
    'verified',
    v_user_id,
    now(),
    true
  ),
  (
    v_user_id,
    'demo-piassa-pending',
    '[DEMO] Piassa Console Spot (Pending)',
    'Sample unverified zone submission waiting in the Admin approval queue.',
    'Addis Ababa',
    'Piassa',
    'Sample Road 8, Piassa (Demo)',
    9.0330,
    38.7500,
    '+251 900 000 003',
    '{"weekdays": "10:00 - 20:00"}'::jsonb,
    NULL,
    false,
    'pending',
    NULL,
    NULL,
    true
  )
  ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_zone1_id FROM public.gaming_zones WHERE slug = 'demo-bole-gaming-hub';
  SELECT id INTO v_zone2_id FROM public.gaming_zones WHERE slug = 'demo-adama-esports-lounge';

  IF v_zone1_id IS NOT NULL THEN
    INSERT INTO public.gaming_zone_games (zone_id, game_title, platform)
    VALUES
      (v_zone1_id, 'EA Sports FC 25', 'PlayStation 5'),
      (v_zone1_id, 'Valorant', 'PC')
    ON CONFLICT (zone_id, game_title, platform) DO NOTHING;

    IF NOT EXISTS (SELECT 1 FROM public.gaming_zone_equipment WHERE zone_id = v_zone1_id) THEN
      INSERT INTO public.gaming_zone_equipment (zone_id, equipment_type, name, specs, quantity)
      VALUES
        (v_zone1_id, 'PC', 'Demo Gaming PC', 'RTX 4060 / 16GB RAM / 144Hz', 10),
        (v_zone1_id, 'PlayStation 5', 'PS5 Lounge Booth', '4K 60Hz TV, 2 DualSense', 4);
    END IF;
  END IF;

  IF v_zone2_id IS NOT NULL THEN
    INSERT INTO public.gaming_zone_games (zone_id, game_title, platform)
    VALUES (v_zone2_id, 'Tekken 8', 'PlayStation 5')
    ON CONFLICT (zone_id, game_title, platform) DO NOTHING;
  END IF;

  -- 3. Sample Organization & Community
  INSERT INTO public.organizations (
    owner_id, slug, name, description, org_type, city, verification_status, verified_by, verified_at
  ) VALUES (
    v_user_id,
    'demo-abyssinia-esports',
    '[DEMO] Abyssinia Esports Club',
    'Sample verified organization record for testing Pillar D.',
    'esports_org',
    'Addis Ababa',
    'verified',
    v_user_id,
    now()
  )
  ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_org_id FROM public.organizations WHERE slug = 'demo-abyssinia-esports';

  INSERT INTO public.communities (
    creator_id, organization_id, slug, name, description, focus_game, city, is_public, moderation_status
  ) VALUES (
    v_user_id,
    v_org_id,
    'demo-addis-fgc',
    '[DEMO] Addis Fighting Game Community',
    'Sample community for Tekken 8 & Street Fighter 6 casual meetups.',
    'Tekken 8',
    'Addis Ababa',
    true,
    'active'
  )
  ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_comm_id FROM public.communities WHERE slug = 'demo-addis-fgc';

  -- 4. Sample Tournament & Match
  INSERT INTO public.tournaments (
    organizer_id, organization_id, zone_id, slug, title, description,
    game_title, format, competition_type, bracket_format, location, city,
    start_date, registration_deadline, participant_limit, rules, prize_info, status
  ) VALUES (
    v_user_id,
    v_org_id,
    v_zone1_id,
    'demo-addis-tekken-open',
    '[DEMO] Addis Tekken 8 Open',
    'Sample open-registration tournament for testing tournament registration and match scoring.',
    'Tekken 8',
    'physical',
    'solo',
    'single_elimination',
    'Sample Bole Venue',
    'Addis Ababa',
    now() + interval '7 days',
    now() + interval '6 days',
    32,
    'Sample demo tournament rules.',
    'Sample community recognition',
    'registration_open'
  )
  ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_tourn_id FROM public.tournaments WHERE slug = 'demo-addis-tekken-open';

  IF v_tourn_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.tournament_matches WHERE tournament_id = v_tourn_id) THEN
    INSERT INTO public.tournament_matches (
      tournament_id, round_number, match_label, participant_a_name, participant_b_name, scheduled_at, status
    ) VALUES (
      v_tourn_id, 1, 'Qualifier A', 'Demo Player 1', 'Demo Player 2', now() + interval '7 days', 'scheduled'
    );
  END IF;

  -- 5. Sample Community Event
  INSERT INTO public.events (
    organizer_id, community_id, organization_id, zone_id, slug, title, description,
    category, format, location, city, start_date, participant_limit, status
  ) VALUES (
    v_user_id,
    v_comm_id,
    v_org_id,
    v_zone1_id,
    'demo-game-dev-meetup',
    '[DEMO] Ethiopian Game Dev & Esports Meetup',
    'Sample workshop and community gathering for testing event registration.',
    'workshop',
    'physical',
    'Addis Ababa (Demo)',
    'Addis Ababa',
    now() + interval '10 days',
    50,
    'registration_open'
  )
  ON CONFLICT (slug) DO NOTHING;

  -- 6. Sample Ethiopian Game Developer & Games
  INSERT INTO public.game_developers (
    profile_id, name, slug, bio, city, is_verified
  ) VALUES (
    v_user_id,
    '[DEMO] Addis Indie Studio',
    'demo-addis-indie',
    'Sample local game developer profile for testing Pillar E.',
    'Addis Ababa',
    true
  )
  ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_dev_id FROM public.game_developers WHERE slug = 'demo-addis-indie';

  IF v_dev_id IS NOT NULL THEN
    INSERT INTO public.games (
      developer_id, submitted_by, slug, title, tagline, description,
      category, platforms, release_status, approval_status, reviewed_by, reviewed_at
    ) VALUES
    (
      v_dev_id,
      v_user_id,
      'demo-highland-runners',
      '[DEMO] Highland Runners',
      'Sample Ethiopian arcade runner project',
      'Demonstration Ethiopian game listing used for testing Ethiopian Game Discovery.',
      'Action',
      ARRAY['PC', 'Android'],
      'beta',
      'verified',
      v_user_id,
      now()
    ),
    (
      v_dev_id,
      v_user_id,
      'demo-axum-tactics',
      '[DEMO] Axum Tactics (Pending Review)',
      'Sample pending submission for Admin moderation',
      'Sample game awaiting administrator review in /dashboard/admin.',
      'Strategy',
      ARRAY['PC'],
      'in_development',
      'pending',
      NULL,
      NULL
    )
    ON CONFLICT (slug) DO NOTHING;
  END IF;

END $$;

-- ============================================================================
-- CLEANUP BEFORE REAL LAUNCH (Uncomment and run to remove all [DEMO] rows):
-- DELETE FROM public.games WHERE slug LIKE 'demo-%';
-- DELETE FROM public.game_developers WHERE slug LIKE 'demo-%';
-- DELETE FROM public.events WHERE slug LIKE 'demo-%';
-- DELETE FROM public.tournaments WHERE slug LIKE 'demo-%';
-- DELETE FROM public.communities WHERE slug LIKE 'demo-%';
-- DELETE FROM public.organizations WHERE slug LIKE 'demo-%';
-- DELETE FROM public.gaming_zones WHERE slug LIKE 'demo-%';
-- ============================================================================
