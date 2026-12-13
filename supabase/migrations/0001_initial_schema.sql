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
