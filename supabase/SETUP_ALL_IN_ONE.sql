-- GEBETA Complete Database Setup (Idempotent - safe to re-run in Supabase SQL Editor)

-- GEBETA Database Schema (0001_initial_schema.sql)
-- Normalized PostgreSQL schema for Ethiopian Gaming & Esports Network

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Custom ENUM types
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM (
    'gamer',
    'zone_owner',
    'org_rep',
    'tournament_organizer',
    'admin'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE verification_status AS ENUM (
    'pending',
    'verified',
    'rejected',
    'suspended'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE booking_status AS ENUM (
    'pending',
    'accepted',
    'rejected',
    'cancelled',
    'completed'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE event_status AS ENUM (
    'draft',
    'published',
    'registration_open',
    'registration_closed',
    'ongoing',
    'completed',
    'cancelled'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 1. PROFILES
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text NOT NULL UNIQUE,
  display_name text NOT NULL,
  role user_role NOT NULL DEFAULT 'gamer',
  avatar_url text,
  bio text,
  city text,
  country text NOT NULL DEFAULT 'Ethiopia',
  favorite_games text[] NOT NULL DEFAULT '{}',
  gaming_interests text[] NOT NULL DEFAULT '{}',
  achievements jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_minor boolean NOT NULL DEFAULT false,
  hide_contact_info boolean NOT NULL DEFAULT true,
  is_suspended boolean NOT NULL DEFAULT false,
  suspended_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT profiles_username_format CHECK (username ~ '^[a-z0-9_]{3,30}$')
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_city ON public.profiles(city);

-- Gamer connections (follow/connect)
CREATE TABLE IF NOT EXISTS public.gamer_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  following_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT gamer_connections_no_self CHECK (follower_id <> following_id),
  CONSTRAINT gamer_connections_unique UNIQUE (follower_id, following_id)
);

CREATE INDEX IF NOT EXISTS idx_gamer_connections_follower ON public.gamer_connections(follower_id);
CREATE INDEX IF NOT EXISTS idx_gamer_connections_following ON public.gamer_connections(following_id);

-- 2. GAMING ZONES
CREATE TABLE IF NOT EXISTS public.gaming_zones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text NOT NULL,
  city text NOT NULL,
  subcity_area text,
  address text NOT NULL,
  latitude double precision,
  longitude double precision,
  contact_phone text,
  contact_email text,
  website_url text,
  operating_hours jsonb NOT NULL DEFAULT '{}'::jsonb,
  pricing_summary text,
  pricing_verified boolean NOT NULL DEFAULT false,
  verification_status verification_status NOT NULL DEFAULT 'pending',
  verified_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  verified_at timestamptz,
  rejection_reason text,
  cover_image_url text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT gaming_zones_lat_range CHECK (latitude IS NULL OR (latitude >= -90 AND latitude <= 90)),
  CONSTRAINT gaming_zones_lng_range CHECK (longitude IS NULL OR (longitude >= -180 AND longitude <= 180))
);

CREATE INDEX IF NOT EXISTS idx_gaming_zones_owner ON public.gaming_zones(owner_id);
CREATE INDEX IF NOT EXISTS idx_gaming_zones_city ON public.gaming_zones(city);
CREATE INDEX IF NOT EXISTS idx_gaming_zones_status ON public.gaming_zones(verification_status);

-- 3. GAMING ZONE IMAGES
CREATE TABLE IF NOT EXISTS public.gaming_zone_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  zone_id uuid NOT NULL REFERENCES public.gaming_zones(id) ON DELETE CASCADE,
  image_url text NOT NULL,
  caption text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_zone_images_zone ON public.gaming_zone_images(zone_id);

-- 4. GAMING ZONE GAMES
CREATE TABLE IF NOT EXISTS public.gaming_zone_games (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  zone_id uuid NOT NULL REFERENCES public.gaming_zones(id) ON DELETE CASCADE,
  game_title text NOT NULL,
  platform text NOT NULL,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT gaming_zone_games_unique UNIQUE (zone_id, game_title, platform)
);

CREATE INDEX IF NOT EXISTS idx_zone_games_zone ON public.gaming_zone_games(zone_id);
CREATE INDEX IF NOT EXISTS idx_zone_games_title ON public.gaming_zone_games(game_title);

-- 5. GAMING ZONE EQUIPMENT
CREATE TABLE IF NOT EXISTS public.gaming_zone_equipment (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  zone_id uuid NOT NULL REFERENCES public.gaming_zones(id) ON DELETE CASCADE,
  equipment_type text NOT NULL,
  name text NOT NULL,
  specs text,
  quantity integer CHECK (quantity IS NULL OR quantity >= 0),
  hourly_rate_etb numeric(10, 2) CHECK (hourly_rate_etb IS NULL OR hourly_rate_etb >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_zone_equipment_zone ON public.gaming_zone_equipment(zone_id);
CREATE INDEX IF NOT EXISTS idx_zone_equipment_type ON public.gaming_zone_equipment(equipment_type);

-- 6. BOOKINGS
CREATE TABLE IF NOT EXISTS public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  zone_id uuid NOT NULL REFERENCES public.gaming_zones(id) ON DELETE CASCADE,
  gamer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  preferred_date date NOT NULL,
  preferred_time text NOT NULL,
  duration_hours integer NOT NULL DEFAULT 1 CHECK (duration_hours BETWEEN 1 AND 12),
  player_count integer NOT NULL DEFAULT 1 CHECK (player_count BETWEEN 1 AND 20),
  requested_equipment text,
  contact_phone text NOT NULL,
  notes text,
  status booking_status NOT NULL DEFAULT 'pending',
  owner_response text,
  responded_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  responded_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_bookings_zone ON public.bookings(zone_id);
CREATE INDEX IF NOT EXISTS idx_bookings_gamer ON public.bookings(gamer_id);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON public.bookings(status);

-- Prevent duplicate active bookings for the same gamer, zone, date, and time slot
CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_no_duplicate_active
  ON public.bookings(zone_id, gamer_id, preferred_date, preferred_time)
  WHERE status IN ('pending', 'accepted');

-- 7. GAME DEVELOPERS
CREATE TABLE IF NOT EXISTS public.game_developers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  bio text,
  city text,
  website_url text,
  contact_email text,
  logo_url text,
  is_verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_game_developers_profile ON public.game_developers(profile_id);

-- 8. ETHIOPIAN GAMES
CREATE TABLE IF NOT EXISTS public.games (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  developer_id uuid NOT NULL REFERENCES public.game_developers(id) ON DELETE CASCADE,
  submitted_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  tagline text,
  description text NOT NULL,
  category text NOT NULL,
  platforms text[] NOT NULL DEFAULT '{}',
  release_status text NOT NULL DEFAULT 'in_development'
    CHECK (release_status IN ('in_development', 'alpha', 'beta', 'released')),
  cover_image_url text,
  screenshots text[] NOT NULL DEFAULT '{}',
  play_url text,
  approval_status verification_status NOT NULL DEFAULT 'pending',
  reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_games_developer ON public.games(developer_id);
CREATE INDEX IF NOT EXISTS idx_games_approval ON public.games(approval_status);
CREATE INDEX IF NOT EXISTS idx_games_category ON public.games(category);

-- 9. ORGANIZATIONS
CREATE TABLE IF NOT EXISTS public.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text NOT NULL,
  org_type text NOT NULL DEFAULT 'esports_org'
    CHECK (org_type IN ('esports_org', 'gaming_club', 'university_club', 'sponsor', 'developer_collective')),
  city text,
  logo_url text,
  banner_url text,
  website_url text,
  contact_email text,
  verification_status verification_status NOT NULL DEFAULT 'pending',
  verified_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_organizations_owner ON public.organizations(owner_id);
CREATE INDEX IF NOT EXISTS idx_organizations_status ON public.organizations(verification_status);

-- 10. ORGANIZATION MEMBERS
CREATE TABLE IF NOT EXISTS public.organization_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  member_role text NOT NULL DEFAULT 'member'
    CHECK (member_role IN ('representative', 'manager', 'player', 'member')),
  joined_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT org_members_unique UNIQUE (organization_id, profile_id)
);

CREATE INDEX IF NOT EXISTS idx_org_members_org ON public.organization_members(organization_id);
CREATE INDEX IF NOT EXISTS idx_org_members_profile ON public.organization_members(profile_id);

-- 11. COMMUNITIES
CREATE TABLE IF NOT EXISTS public.communities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  organization_id uuid REFERENCES public.organizations(id) ON DELETE SET NULL,
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text NOT NULL,
  focus_game text,
  city text,
  is_public boolean NOT NULL DEFAULT true,
  cover_image_url text,
  moderation_status text NOT NULL DEFAULT 'active'
    CHECK (moderation_status IN ('active', 'flagged', 'suspended')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_communities_creator ON public.communities(creator_id);
CREATE INDEX IF NOT EXISTS idx_communities_status ON public.communities(moderation_status);

-- 12. COMMUNITY MEMBERS
CREATE TABLE IF NOT EXISTS public.community_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  community_id uuid NOT NULL REFERENCES public.communities(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'member'
    CHECK (role IN ('admin', 'moderator', 'member')),
  joined_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT community_members_unique UNIQUE (community_id, profile_id)
);

CREATE INDEX IF NOT EXISTS idx_community_members_comm ON public.community_members(community_id);
CREATE INDEX IF NOT EXISTS idx_community_members_profile ON public.community_members(profile_id);

-- 13. TEAMS
CREATE TABLE IF NOT EXISTS public.teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE SET NULL,
  captain_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text NOT NULL,
  tag text NOT NULL,
  game_title text NOT NULL,
  logo_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT teams_tag_length CHECK (char_length(tag) BETWEEN 2 AND 8)
);

CREATE INDEX IF NOT EXISTS idx_teams_captain ON public.teams(captain_id);
CREATE INDEX IF NOT EXISTS idx_teams_org ON public.teams(organization_id);

-- 14. TEAM MEMBERS
CREATE TABLE IF NOT EXISTS public.team_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  in_game_role text,
  joined_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT team_members_unique UNIQUE (team_id, profile_id)
);

CREATE INDEX IF NOT EXISTS idx_team_members_team ON public.team_members(team_id);
CREATE INDEX IF NOT EXISTS idx_team_members_profile ON public.team_members(profile_id);

-- 15. TOURNAMENTS
CREATE TABLE IF NOT EXISTS public.tournaments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organizer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  organization_id uuid REFERENCES public.organizations(id) ON DELETE SET NULL,
  zone_id uuid REFERENCES public.gaming_zones(id) ON DELETE SET NULL,
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  description text NOT NULL,
  banner_url text,
  game_title text NOT NULL,
  format text NOT NULL DEFAULT 'online' CHECK (format IN ('online', 'physical', 'hybrid')),
  competition_type text NOT NULL DEFAULT 'solo' CHECK (competition_type IN ('solo', 'team')),
  bracket_format text NOT NULL DEFAULT 'single_elimination'
    CHECK (bracket_format IN ('single_elimination', 'double_elimination', 'round_robin', 'swiss', 'custom')),
  location text,
  city text,
  start_date timestamptz NOT NULL,
  end_date timestamptz,
  registration_deadline timestamptz,
  participant_limit integer CHECK (participant_limit IS NULL OR participant_limit >= 2),
  rules text,
  prize_info text,
  status event_status NOT NULL DEFAULT 'draft',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tournaments_organizer ON public.tournaments(organizer_id);
CREATE INDEX IF NOT EXISTS idx_tournaments_status ON public.tournaments(status);
CREATE INDEX IF NOT EXISTS idx_tournaments_start ON public.tournaments(start_date);

-- 16. TOURNAMENT REGISTRATIONS
CREATE TABLE IF NOT EXISTS public.tournament_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  participant_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  team_id uuid REFERENCES public.teams(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected', 'withdrawn')),
  seed integer,
  notes text,
  registered_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT tournament_reg_unique UNIQUE (tournament_id, participant_id)
);

CREATE INDEX IF NOT EXISTS idx_tournament_reg_tournament ON public.tournament_registrations(tournament_id);
CREATE INDEX IF NOT EXISTS idx_tournament_reg_participant ON public.tournament_registrations(participant_id);

-- 17. TOURNAMENT MATCHES
CREATE TABLE IF NOT EXISTS public.tournament_matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  round_number integer NOT NULL DEFAULT 1,
  match_label text NOT NULL,
  participant_a_name text NOT NULL,
  participant_b_name text NOT NULL,
  scheduled_at timestamptz,
  score_a integer,
  score_b integer,
  winner_name text,
  status text NOT NULL DEFAULT 'scheduled'
    CHECK (status IN ('scheduled', 'live', 'completed', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tournament_matches_tournament ON public.tournament_matches(tournament_id);

-- 18. EVENTS
CREATE TABLE IF NOT EXISTS public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organizer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  community_id uuid REFERENCES public.communities(id) ON DELETE SET NULL,
  organization_id uuid REFERENCES public.organizations(id) ON DELETE SET NULL,
  zone_id uuid REFERENCES public.gaming_zones(id) ON DELETE SET NULL,
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  description text NOT NULL,
  image_url text,
  game_title text,
  category text NOT NULL DEFAULT 'meetup'
    CHECK (category IN ('tournament', 'meetup', 'workshop', 'watch_party', 'community_night')),
  format text NOT NULL DEFAULT 'physical' CHECK (format IN ('online', 'physical')),
  location text,
  city text,
  start_date timestamptz NOT NULL,
  end_date timestamptz,
  registration_deadline timestamptz,
  participant_limit integer CHECK (participant_limit IS NULL OR participant_limit >= 1),
  status event_status NOT NULL DEFAULT 'draft',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_events_organizer ON public.events(organizer_id);
CREATE INDEX IF NOT EXISTS idx_events_status ON public.events(status);
CREATE INDEX IF NOT EXISTS idx_events_start ON public.events(start_date);

-- 19. EVENT REGISTRATIONS
CREATE TABLE IF NOT EXISTS public.event_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'registered'
    CHECK (status IN ('registered', 'waitlisted', 'cancelled', 'attended')),
  notes text,
  registered_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT event_reg_unique UNIQUE (event_id, profile_id)
);

CREATE INDEX IF NOT EXISTS idx_event_reg_event ON public.event_registrations(event_id);
CREATE INDEX IF NOT EXISTS idx_event_reg_profile ON public.event_registrations(profile_id);

-- 20. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  link_url text,
  is_read boolean NOT NULL DEFAULT false,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id, is_read, created_at DESC);

-- 21. REPORTS
CREATE TABLE IF NOT EXISTS public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_type text NOT NULL
    CHECK (target_type IN ('profile', 'gaming_zone', 'tournament', 'event', 'community', 'organization', 'game')),
  target_id uuid NOT NULL,
  reason text NOT NULL,
  details text,
  status text NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'in_review', 'resolved', 'dismissed')),
  reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  resolution_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reports_status ON public.reports(status);
CREATE INDEX IF NOT EXISTS idx_reports_target ON public.reports(target_type, target_id);

-- 22. ANNOUNCEMENTS
CREATE TABLE IF NOT EXISTS public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  scope text NOT NULL DEFAULT 'platform'
    CHECK (scope IN ('platform', 'zone', 'organization', 'community', 'tournament')),
  scope_id uuid,
  title text NOT NULL,
  body text NOT NULL,
  is_pinned boolean NOT NULL DEFAULT false,
  published_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_announcements_scope ON public.announcements(scope, scope_id, published_at DESC);


-- GEBETA Row Level Security Policies (0002_rls_policies.sql)

-- Helper functions for RLS (SECURITY DEFINER to avoid infinite recursion on profiles)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
      AND is_suspended = false
  );
$$;

CREATE OR REPLACE FUNCTION public.current_user_not_suspended()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND is_suspended = false
  );
$$;

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gamer_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gaming_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gaming_zone_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gaming_zone_games ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gaming_zone_equipment ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_developers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.games ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.communities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tournaments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tournament_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tournament_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;

-- 1. PROFILES
DROP POLICY IF EXISTS "Public profiles are viewable for non-suspended users" ON public.profiles;
CREATE POLICY "Public profiles are viewable for non-suspended users"
  ON public.profiles FOR SELECT
  USING (is_suspended = false OR id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile without escalating role" ON public.profiles;
CREATE POLICY "Users can update own profile without escalating role"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

-- 2. GAMER CONNECTIONS
DROP POLICY IF EXISTS "Connections viewable by everyone" ON public.gamer_connections;
CREATE POLICY "Connections viewable by everyone"
  ON public.gamer_connections FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Users manage own connections" ON public.gamer_connections;
CREATE POLICY "Users manage own connections"
  ON public.gamer_connections FOR INSERT
  WITH CHECK (auth.uid() = follower_id AND public.current_user_not_suspended());

DROP POLICY IF EXISTS "Users can unfollow" ON public.gamer_connections;
CREATE POLICY "Users can unfollow"
  ON public.gamer_connections FOR DELETE
  USING (auth.uid() = follower_id OR public.is_admin());

-- 3. GAMING ZONES
DROP POLICY IF EXISTS "Verified active zones are public; owners and admins see own/all" ON public.gaming_zones;
CREATE POLICY "Verified active zones are public; owners and admins see own/all"
  ON public.gaming_zones FOR SELECT
  USING (
    (verification_status = 'verified' AND is_active = true)
    OR owner_id = auth.uid()
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "Zone owners and admins can submit gaming zones" ON public.gaming_zones;
CREATE POLICY "Zone owners and admins can submit gaming zones"
  ON public.gaming_zones FOR INSERT
  WITH CHECK (
    auth.uid() = owner_id
    AND public.current_user_not_suspended()
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role IN ('zone_owner', 'admin')
    )
  );

DROP POLICY IF EXISTS "Owners can update their own zones; admins can update any" ON public.gaming_zones;
CREATE POLICY "Owners can update their own zones; admins can update any"
  ON public.gaming_zones FOR UPDATE
  USING (owner_id = auth.uid() OR public.is_admin())
  WITH CHECK (owner_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Owners or admins can delete own zones" ON public.gaming_zones;
CREATE POLICY "Owners or admins can delete own zones"
  ON public.gaming_zones FOR DELETE
  USING (owner_id = auth.uid() OR public.is_admin());

-- 4. GAMING ZONE IMAGES, GAMES, EQUIPMENT
DROP POLICY IF EXISTS "Zone media readable when zone is readable" ON public.gaming_zone_images;
CREATE POLICY "Zone media readable when zone is readable"
  ON public.gaming_zone_images FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.gaming_zones z
      WHERE z.id = zone_id
        AND ((z.verification_status = 'verified' AND z.is_active = true) OR z.owner_id = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "Zone owners manage own zone images" ON public.gaming_zone_images;
CREATE POLICY "Zone owners manage own zone images"
  ON public.gaming_zone_images FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.gaming_zones z
      WHERE z.id = zone_id AND (z.owner_id = auth.uid() OR public.is_admin())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.gaming_zones z
      WHERE z.id = zone_id AND (z.owner_id = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "Zone games readable when zone is readable" ON public.gaming_zone_games;
CREATE POLICY "Zone games readable when zone is readable"
  ON public.gaming_zone_games FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.gaming_zones z
      WHERE z.id = zone_id
        AND ((z.verification_status = 'verified' AND z.is_active = true) OR z.owner_id = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "Zone owners manage own zone games" ON public.gaming_zone_games;
CREATE POLICY "Zone owners manage own zone games"
  ON public.gaming_zone_games FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.gaming_zones z
      WHERE z.id = zone_id AND (z.owner_id = auth.uid() OR public.is_admin())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.gaming_zones z
      WHERE z.id = zone_id AND (z.owner_id = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "Zone equipment readable when zone is readable" ON public.gaming_zone_equipment;
CREATE POLICY "Zone equipment readable when zone is readable"
  ON public.gaming_zone_equipment FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.gaming_zones z
      WHERE z.id = zone_id
        AND ((z.verification_status = 'verified' AND z.is_active = true) OR z.owner_id = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "Zone owners manage own zone equipment" ON public.gaming_zone_equipment;
CREATE POLICY "Zone owners manage own zone equipment"
  ON public.gaming_zone_equipment FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.gaming_zones z
      WHERE z.id = zone_id AND (z.owner_id = auth.uid() OR public.is_admin())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.gaming_zones z
      WHERE z.id = zone_id AND (z.owner_id = auth.uid() OR public.is_admin())
    )
  );

-- 5. BOOKINGS
DROP POLICY IF EXISTS "Gamers view own bookings; zone owners view bookings for own zones" ON public.bookings;
CREATE POLICY "Gamers view own bookings; zone owners view bookings for own zones"
  ON public.bookings FOR SELECT
  USING (
    gamer_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.gaming_zones z
      WHERE z.id = zone_id AND z.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Authenticated gamers create bookings for verified active zones" ON public.bookings;
CREATE POLICY "Authenticated gamers create bookings for verified active zones"
  ON public.bookings FOR INSERT
  WITH CHECK (
    gamer_id = auth.uid()
    AND public.current_user_not_suspended()
    AND EXISTS (
      SELECT 1 FROM public.gaming_zones z
      WHERE z.id = zone_id AND z.verification_status = 'verified' AND z.is_active = true
    )
  );

DROP POLICY IF EXISTS "Gamers can cancel own pending bookings; owners can update bookings for their zones" ON public.bookings;
CREATE POLICY "Gamers can cancel own pending bookings; owners can update bookings for their zones"
  ON public.bookings FOR UPDATE
  USING (
    gamer_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.gaming_zones z
      WHERE z.id = zone_id AND z.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    gamer_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.gaming_zones z
      WHERE z.id = zone_id AND z.owner_id = auth.uid()
    )
  );

-- 6. GAME DEVELOPERS & GAMES
DROP POLICY IF EXISTS "Game developers readable publicly" ON public.game_developers;
CREATE POLICY "Game developers readable publicly"
  ON public.game_developers FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Authenticated users create own developer profile" ON public.game_developers;
CREATE POLICY "Authenticated users create own developer profile"
  ON public.game_developers FOR INSERT
  WITH CHECK (auth.uid() = profile_id AND public.current_user_not_suspended());

DROP POLICY IF EXISTS "Developers update own profile or admin" ON public.game_developers;
CREATE POLICY "Developers update own profile or admin"
  ON public.game_developers FOR UPDATE
  USING (profile_id = auth.uid() OR public.is_admin())
  WITH CHECK (profile_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Approved games are public; submitters and admins see pending" ON public.games;
CREATE POLICY "Approved games are public; submitters and admins see pending"
  ON public.games FOR SELECT
  USING (
    approval_status = 'verified'
    OR submitted_by = auth.uid()
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "Authenticated users submit games" ON public.games;
CREATE POLICY "Authenticated users submit games"
  ON public.games FOR INSERT
  WITH CHECK (submitted_by = auth.uid() AND public.current_user_not_suspended());

DROP POLICY IF EXISTS "Submitters edit own games; admins review any" ON public.games;
CREATE POLICY "Submitters edit own games; admins review any"
  ON public.games FOR UPDATE
  USING (submitted_by = auth.uid() OR public.is_admin())
  WITH CHECK (submitted_by = auth.uid() OR public.is_admin());

-- 7. ORGANIZATIONS & MEMBERS
DROP POLICY IF EXISTS "Verified organizations public; owners/members/admins see pending" ON public.organizations;
CREATE POLICY "Verified organizations public; owners/members/admins see pending"
  ON public.organizations FOR SELECT
  USING (
    verification_status = 'verified'
    OR owner_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.organization_members om
      WHERE om.organization_id = id AND om.profile_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Org reps and admins create organizations" ON public.organizations;
CREATE POLICY "Org reps and admins create organizations"
  ON public.organizations FOR INSERT
  WITH CHECK (
    owner_id = auth.uid()
    AND public.current_user_not_suspended()
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role IN ('org_rep', 'admin')
    )
  );

DROP POLICY IF EXISTS "Owners and admins update organizations" ON public.organizations;
CREATE POLICY "Owners and admins update organizations"
  ON public.organizations FOR UPDATE
  USING (owner_id = auth.uid() OR public.is_admin())
  WITH CHECK (owner_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Org members visible for visible orgs" ON public.organization_members;
CREATE POLICY "Org members visible for visible orgs"
  ON public.organization_members FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.organizations o
      WHERE o.id = organization_id
        AND (o.verification_status = 'verified' OR o.owner_id = auth.uid() OR public.is_admin())
    )
    OR profile_id = auth.uid()
  );

DROP POLICY IF EXISTS "Org owners and admins manage members" ON public.organization_members;
CREATE POLICY "Org owners and admins manage members"
  ON public.organization_members FOR ALL
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.organizations o
      WHERE o.id = organization_id AND o.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.organizations o
      WHERE o.id = organization_id AND o.owner_id = auth.uid()
    )
  );

-- 8. COMMUNITIES & MEMBERS
DROP POLICY IF EXISTS "Active public communities readable" ON public.communities;
CREATE POLICY "Active public communities readable"
  ON public.communities FOR SELECT
  USING (
    (moderation_status = 'active' AND is_public = true)
    OR creator_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.community_members cm
      WHERE cm.community_id = id AND cm.profile_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Authenticated users create communities" ON public.communities;
CREATE POLICY "Authenticated users create communities"
  ON public.communities FOR INSERT
  WITH CHECK (creator_id = auth.uid() AND public.current_user_not_suspended());

DROP POLICY IF EXISTS "Creators and admins update communities" ON public.communities;
CREATE POLICY "Creators and admins update communities"
  ON public.communities FOR UPDATE
  USING (creator_id = auth.uid() OR public.is_admin())
  WITH CHECK (creator_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Community members readable" ON public.community_members;
CREATE POLICY "Community members readable"
  ON public.community_members FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Users join active public communities" ON public.community_members;
CREATE POLICY "Users join active public communities"
  ON public.community_members FOR INSERT
  WITH CHECK (
    profile_id = auth.uid()
    AND public.current_user_not_suspended()
    AND EXISTS (
      SELECT 1 FROM public.communities c
      WHERE c.id = community_id AND c.moderation_status = 'active'
    )
  );

DROP POLICY IF EXISTS "Users leave communities or creators/admins remove" ON public.community_members;
CREATE POLICY "Users leave communities or creators/admins remove"
  ON public.community_members FOR DELETE
  USING (
    profile_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.communities c
      WHERE c.id = community_id AND c.creator_id = auth.uid()
    )
  );

-- 9. TEAMS & MEMBERS
DROP POLICY IF EXISTS "Teams publicly readable" ON public.teams;
CREATE POLICY "Teams publicly readable"
  ON public.teams FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Authenticated users create teams" ON public.teams;
CREATE POLICY "Authenticated users create teams"
  ON public.teams FOR INSERT
  WITH CHECK (captain_id = auth.uid() AND public.current_user_not_suspended());

DROP POLICY IF EXISTS "Captains and admins manage teams" ON public.teams;
CREATE POLICY "Captains and admins manage teams"
  ON public.teams FOR UPDATE
  USING (captain_id = auth.uid() OR public.is_admin())
  WITH CHECK (captain_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Team members publicly readable" ON public.team_members;
CREATE POLICY "Team members publicly readable"
  ON public.team_members FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Team captains manage roster" ON public.team_members;
CREATE POLICY "Team captains manage roster"
  ON public.team_members FOR ALL
  USING (
    profile_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.teams t
      WHERE t.id = team_id AND t.captain_id = auth.uid()
    )
  )
  WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.teams t
      WHERE t.id = team_id AND t.captain_id = auth.uid()
    )
  );

-- 10. TOURNAMENTS, REGISTRATIONS, MATCHES
DROP POLICY IF EXISTS "Published tournaments public; drafts for organizers/admins" ON public.tournaments;
CREATE POLICY "Published tournaments public; drafts for organizers/admins"
  ON public.tournaments FOR SELECT
  USING (
    status <> 'draft'
    OR organizer_id = auth.uid()
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "Tournament organizers and admins create tournaments" ON public.tournaments;
CREATE POLICY "Tournament organizers and admins create tournaments"
  ON public.tournaments FOR INSERT
  WITH CHECK (
    organizer_id = auth.uid()
    AND public.current_user_not_suspended()
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role IN ('tournament_organizer', 'org_rep', 'admin')
    )
  );

DROP POLICY IF EXISTS "Organizers and admins update tournaments" ON public.tournaments;
CREATE POLICY "Organizers and admins update tournaments"
  ON public.tournaments FOR UPDATE
  USING (organizer_id = auth.uid() OR public.is_admin())
  WITH CHECK (organizer_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Tournament registrations viewable by participant, organizer, or admin" ON public.tournament_registrations;
CREATE POLICY "Tournament registrations viewable by participant, organizer, or admin"
  ON public.tournament_registrations FOR SELECT
  USING (
    participant_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.tournaments t
      WHERE t.id = tournament_id AND t.organizer_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Gamers register for open tournaments" ON public.tournament_registrations;
CREATE POLICY "Gamers register for open tournaments"
  ON public.tournament_registrations FOR INSERT
  WITH CHECK (
    participant_id = auth.uid()
    AND public.current_user_not_suspended()
    AND EXISTS (
      SELECT 1 FROM public.tournaments t
      WHERE t.id = tournament_id AND t.status = 'registration_open'
    )
  );

DROP POLICY IF EXISTS "Participants withdraw or organizers/admins manage registrations" ON public.tournament_registrations;
CREATE POLICY "Participants withdraw or organizers/admins manage registrations"
  ON public.tournament_registrations FOR UPDATE
  USING (
    participant_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.tournaments t
      WHERE t.id = tournament_id AND t.organizer_id = auth.uid()
    )
  )
  WITH CHECK (
    participant_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.tournaments t
      WHERE t.id = tournament_id AND t.organizer_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Matches viewable on visible tournaments" ON public.tournament_matches;
CREATE POLICY "Matches viewable on visible tournaments"
  ON public.tournament_matches FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.tournaments t
      WHERE t.id = tournament_id AND (t.status <> 'draft' OR t.organizer_id = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "Only tournament organizers and admins manage matches and results" ON public.tournament_matches;
CREATE POLICY "Only tournament organizers and admins manage matches and results"
  ON public.tournament_matches FOR ALL
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.tournaments t
      WHERE t.id = tournament_id AND t.organizer_id = auth.uid()
    )
  )
  WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.tournaments t
      WHERE t.id = tournament_id AND t.organizer_id = auth.uid()
    )
  );

-- 11. EVENTS & REGISTRATIONS
DROP POLICY IF EXISTS "Published events public; drafts for organizers/admins" ON public.events;
CREATE POLICY "Published events public; drafts for organizers/admins"
  ON public.events FOR SELECT
  USING (status <> 'draft' OR organizer_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Authorized roles create events" ON public.events;
CREATE POLICY "Authorized roles create events"
  ON public.events FOR INSERT
  WITH CHECK (
    organizer_id = auth.uid()
    AND public.current_user_not_suspended()
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role IN ('tournament_organizer', 'org_rep', 'zone_owner', 'admin')
    )
  );

DROP POLICY IF EXISTS "Organizers and admins update events" ON public.events;
CREATE POLICY "Organizers and admins update events"
  ON public.events FOR UPDATE
  USING (organizer_id = auth.uid() OR public.is_admin())
  WITH CHECK (organizer_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Event registrations viewable by owner, organizer, or admin" ON public.event_registrations;
CREATE POLICY "Event registrations viewable by owner, organizer, or admin"
  ON public.event_registrations FOR SELECT
  USING (
    profile_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_id AND e.organizer_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users register for open events" ON public.event_registrations;
CREATE POLICY "Users register for open events"
  ON public.event_registrations FOR INSERT
  WITH CHECK (
    profile_id = auth.uid()
    AND public.current_user_not_suspended()
    AND EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_id AND e.status IN ('published', 'registration_open')
    )
  );

DROP POLICY IF EXISTS "Users cancel own registration or organizer manages" ON public.event_registrations;
CREATE POLICY "Users cancel own registration or organizer manages"
  ON public.event_registrations FOR UPDATE
  USING (
    profile_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_id AND e.organizer_id = auth.uid()
    )
  )
  WITH CHECK (
    profile_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_id AND e.organizer_id = auth.uid()
    )
  );

-- 12. NOTIFICATIONS
DROP POLICY IF EXISTS "Users read own notifications" ON public.notifications;
CREATE POLICY "Users read own notifications"
  ON public.notifications FOR SELECT
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users mark own notifications read" ON public.notifications;
CREATE POLICY "Users mark own notifications read"
  ON public.notifications FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- 13. REPORTS
DROP POLICY IF EXISTS "Users read own reports; admins read all" ON public.reports;
CREATE POLICY "Users read own reports; admins read all"
  ON public.reports FOR SELECT
  USING (reporter_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Authenticated users submit reports" ON public.reports;
CREATE POLICY "Authenticated users submit reports"
  ON public.reports FOR INSERT
  WITH CHECK (reporter_id = auth.uid() AND public.current_user_not_suspended());

DROP POLICY IF EXISTS "Admins update reports" ON public.reports;
CREATE POLICY "Admins update reports"
  ON public.reports FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 14. ANNOUNCEMENTS
DROP POLICY IF EXISTS "Announcements publicly readable" ON public.announcements;
CREATE POLICY "Announcements publicly readable"
  ON public.announcements FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Admins and authorized owners publish announcements" ON public.announcements;
CREATE POLICY "Admins and authorized owners publish announcements"
  ON public.announcements FOR INSERT
  WITH CHECK (
    author_id = auth.uid()
    AND public.current_user_not_suspended()
    AND (
      public.is_admin()
      OR (scope <> 'platform' AND EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role IN ('zone_owner', 'org_rep', 'tournament_organizer', 'admin')
      ))
    )
  );

DROP POLICY IF EXISTS "Authors and admins delete announcements" ON public.announcements;
CREATE POLICY "Authors and admins delete announcements"
  ON public.announcements FOR DELETE
  USING (author_id = auth.uid() OR public.is_admin());


-- GEBETA Triggers, Security Guards, and Notification Automation (0003_triggers_and_functions.sql)

-- 1. Automatic updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'profiles', 'gaming_zones', 'bookings', 'game_developers',
    'games', 'organizations', 'communities', 'teams',
    'tournaments', 'tournament_matches', 'events', 'reports'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();', tbl, tbl);
  END LOOP;
END $$;

-- 2. Prevent privilege escalation on profiles (non-admins cannot change role or is_suspended)
CREATE OR REPLACE FUNCTION public.guard_profile_sensitive_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() AND auth.uid() IS NOT NULL THEN
    IF NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'Unauthorized: only administrators can change user roles';
    END IF;
    IF NEW.is_suspended IS DISTINCT FROM OLD.is_suspended THEN
      RAISE EXCEPTION 'Unauthorized: only administrators can change suspension status';
    END IF;
    IF NEW.suspended_reason IS DISTINCT FROM OLD.suspended_reason THEN
      RAISE EXCEPTION 'Unauthorized: only administrators can modify suspension reason';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_profile_sensitive_columns ON public.profiles;
CREATE TRIGGER trg_guard_profile_sensitive_columns
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_profile_sensitive_columns();

-- 3. Prevent non-admins from self-verifying gaming zones, organizations, or games
CREATE OR REPLACE FUNCTION public.guard_verification_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() AND auth.uid() IS NOT NULL THEN
    IF TG_TABLE_NAME = 'gaming_zones' THEN
      IF TG_OP = 'INSERT' THEN
        NEW.verification_status := 'pending';
        NEW.pricing_verified := false;
        NEW.verified_by := NULL;
        NEW.verified_at := NULL;
      ELSIF TG_OP = 'UPDATE' THEN
        IF NEW.verification_status IS DISTINCT FROM OLD.verification_status THEN
          NEW.verification_status := OLD.verification_status;
        END IF;
        IF NEW.pricing_verified IS DISTINCT FROM OLD.pricing_verified THEN
          NEW.pricing_verified := OLD.pricing_verified;
        END IF;
      END IF;
    ELSIF TG_TABLE_NAME = 'organizations' THEN
      IF TG_OP = 'INSERT' THEN
        NEW.verification_status := 'pending';
        NEW.verified_by := NULL;
        NEW.verified_at := NULL;
      ELSIF TG_OP = 'UPDATE' AND NEW.verification_status IS DISTINCT FROM OLD.verification_status THEN
        NEW.verification_status := OLD.verification_status;
      END IF;
    ELSIF TG_TABLE_NAME = 'games' THEN
      IF TG_OP = 'INSERT' THEN
        NEW.approval_status := 'pending';
        NEW.reviewed_by := NULL;
        NEW.reviewed_at := NULL;
      ELSIF TG_OP = 'UPDATE' AND NEW.approval_status IS DISTINCT FROM OLD.approval_status THEN
        NEW.approval_status := OLD.approval_status;
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_zone_verification ON public.gaming_zones;
CREATE TRIGGER trg_guard_zone_verification
  BEFORE INSERT OR UPDATE ON public.gaming_zones
  FOR EACH ROW EXECUTE FUNCTION public.guard_verification_status();

DROP TRIGGER IF EXISTS trg_guard_org_verification ON public.organizations;
CREATE TRIGGER trg_guard_org_verification
  BEFORE INSERT OR UPDATE ON public.organizations
  FOR EACH ROW EXECUTE FUNCTION public.guard_verification_status();

DROP TRIGGER IF EXISTS trg_guard_game_verification ON public.games;
CREATE TRIGGER trg_guard_game_verification
  BEFORE INSERT OR UPDATE ON public.games
  FOR EACH ROW EXECUTE FUNCTION public.guard_verification_status();

-- 4. Auto-create profile when a new auth user signs up (never grants admin role)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  requested_role text;
  assigned_role user_role;
  base_username text;
  final_username text;
  display_name_val text;
BEGIN
  requested_role := COALESCE(NEW.raw_user_meta_data ->> 'role', 'gamer');
  IF requested_role IN ('gamer', 'zone_owner', 'org_rep', 'tournament_organizer') THEN
    assigned_role := requested_role::user_role;
  ELSE
    assigned_role := 'gamer'::user_role;
  END IF;

  base_username := lower(regexp_replace(
    COALESCE(NEW.raw_user_meta_data ->> 'username', split_part(NEW.email, '@', 1)),
    '[^a-z0-9_]',
    '',
    'g'
  ));
  IF char_length(base_username) < 3 THEN
    base_username := 'gebeta_player';
  END IF;
  base_username := left(base_username, 22);
  final_username := base_username;

  IF EXISTS (SELECT 1 FROM public.profiles WHERE username = final_username) THEN
    final_username := base_username || '_' || substr(replace(NEW.id::text, '-', ''), 1, 6);
  END IF;

  display_name_val := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data ->> 'display_name'), ''),
    final_username
  );

  INSERT INTO public.profiles (id, username, display_name, role, city, is_minor)
  VALUES (
    NEW.id,
    final_username,
    display_name_val,
    assigned_role,
    NULLIF(trim(NEW.raw_user_meta_data ->> 'city'), ''),
    COALESCE((NEW.raw_user_meta_data ->> 'is_minor')::boolean, false)
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 5. Booking notifications (new request -> owner; status update -> gamer)
CREATE OR REPLACE FUNCTION public.notify_booking_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_owner_id uuid;
  v_zone_name text;
  v_gamer_name text;
BEGIN
  SELECT owner_id, name INTO v_owner_id, v_zone_name
  FROM public.gaming_zones WHERE id = NEW.zone_id;

  SELECT display_name INTO v_gamer_name
  FROM public.profiles WHERE id = NEW.gamer_id;

  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.notifications (user_id, type, title, message, link_url, metadata)
    VALUES (
      v_owner_id,
      'booking_request',
      'New Booking Request',
      format('%s requested %s (%s at %s).', COALESCE(v_gamer_name, 'A gamer'), v_zone_name, NEW.preferred_date, NEW.preferred_time),
      '/dashboard/owner',
      jsonb_build_object('booking_id', NEW.id, 'zone_id', NEW.zone_id)
    );
  ELSIF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.status IN ('accepted', 'rejected', 'completed') THEN
      INSERT INTO public.notifications (user_id, type, title, message, link_url, metadata)
      VALUES (
        NEW.gamer_id,
        'booking_' || NEW.status::text,
        format('Booking %s', initcap(NEW.status::text)),
        format('Your booking request for %s on %s at %s was %s.', v_zone_name, NEW.preferred_date, NEW.preferred_time, NEW.status::text),
        '/dashboard/gamer',
        jsonb_build_object('booking_id', NEW.id, 'zone_id', NEW.zone_id, 'status', NEW.status)
      );
    ELSIF NEW.status = 'cancelled' THEN
      INSERT INTO public.notifications (user_id, type, title, message, link_url, metadata)
      VALUES (
        v_owner_id,
        'booking_cancelled',
        'Booking Cancelled',
        format('%s cancelled their booking request for %s on %s.', COALESCE(v_gamer_name, 'A gamer'), v_zone_name, NEW.preferred_date),
        '/dashboard/owner',
        jsonb_build_object('booking_id', NEW.id, 'zone_id', NEW.zone_id)
      );
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_booking_changes ON public.bookings;
CREATE TRIGGER trg_notify_booking_changes
  AFTER INSERT OR UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.notify_booking_changes();

-- 6. Storage buckets setup (safe idempotent creation)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('avatars', 'avatars', true, 5242880, ARRAY['image/png', 'image/jpeg', 'image/webp']),
  ('zone-media', 'zone-media', true, 5242880, ARRAY['image/png', 'image/jpeg', 'image/webp']),
  ('game-media', 'game-media', true, 5242880, ARRAY['image/png', 'image/jpeg', 'image/webp']),
  ('org-media', 'org-media', true, 5242880, ARRAY['image/png', 'image/jpeg', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

-- Storage policies: public read, authenticated write to own uid folder
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Public read GEBETA media'
  ) THEN
    CREATE POLICY "Public read GEBETA media"
      ON storage.objects FOR SELECT
      USING (bucket_id IN ('avatars', 'zone-media', 'game-media', 'org-media'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Authenticated upload to own folder'
  ) THEN
    CREATE POLICY "Authenticated upload to own folder"
      ON storage.objects FOR INSERT
      WITH CHECK (
        bucket_id IN ('avatars', 'zone-media', 'game-media', 'org-media')
        AND auth.role() = 'authenticated'
        AND (storage.foldername(name))[1] = auth.uid()::text
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Users delete own uploaded media'
  ) THEN
    CREATE POLICY "Users delete own uploaded media"
      ON storage.objects FOR DELETE
      USING (
        bucket_id IN ('avatars', 'zone-media', 'game-media', 'org-media')
        AND (storage.foldername(name))[1] = auth.uid()::text
      );
  END IF;
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'Skipping storage.objects policies (configure in Supabase Storage UI if needed).';
END $$;

-- Refresh PostgREST schema cache immediately so API routes see new tables
NOTIFY pgrst, 'reload schema';
