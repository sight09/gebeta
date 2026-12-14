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
