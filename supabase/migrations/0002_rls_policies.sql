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
