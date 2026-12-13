import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { DEMO_COOKIE_NAME, isDemoModeEnabled } from "@/lib/demo/config";
import { readDemoStore } from "@/lib/demo/store";
import type { Profile, UserRole } from "@/types/database";
import {
  ALLOWED_BOOKING_TRANSITIONS,
  ROLE_DASHBOARD_PATHS,
  ROLE_LABELS,
  canAccessRoleDashboard,
  canTransitionBookingStatus,
  getDashboardPathForRole,
} from "./roles";

export {
  ALLOWED_BOOKING_TRANSITIONS,
  ROLE_DASHBOARD_PATHS,
  ROLE_LABELS,
  canAccessRoleDashboard,
  canTransitionBookingStatus,
  getDashboardPathForRole,
};

export interface AuthContext {
  userId: string;
  email: string | null;
  profile: Profile;
}

export async function getCurrentUserContext(): Promise<AuthContext | null> {
  if (isDemoModeEnabled()) {
    const cookieStore = await cookies();
    const demoUserId = cookieStore.get(DEMO_COOKIE_NAME)?.value;
    if (demoUserId) {
      const store = readDemoStore();
      const profile = store.profiles.find((p) => p.id === demoUserId);
      if (profile) {
        return {
          userId: profile.id,
          email: `${profile.username}@demo.gebeta.local`,
          profile,
        };
      }
    }
    return null;
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile) return null;

  return {
    userId: user.id,
    email: user.email ?? null,
    profile: profile as Profile,
  };
}

export async function requireAuth(nextPath = "/dashboard"): Promise<AuthContext> {
  const ctx = await getCurrentUserContext();
  if (!ctx) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }
  if (ctx.profile.is_suspended) {
    redirect("/suspended");
  }
  return ctx;
}

export async function requireRole(
  allowedRoles: UserRole[],
  nextPath = "/dashboard"
): Promise<AuthContext> {
  const ctx = await requireAuth(nextPath);
  if (!canAccessRoleDashboard(ctx.profile.role, allowedRoles)) {
    redirect(getDashboardPathForRole(ctx.profile.role));
  }
  return ctx;
}
