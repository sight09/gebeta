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

function isMissingSchemaError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  if (err.code === "PGRST205" || err.code === "42P01") return true;
  const msg = (err.message ?? "").toLowerCase();
  return msg.includes("could not find the table") || msg.includes("does not exist");
}

function buildFallbackUsername(email: string | undefined, userId: string, rawMeta: Record<string, unknown>): string {
  const candidate =
    typeof rawMeta.username === "string"
      ? rawMeta.username
      : (email ?? "player").split("@")[0];
  const cleaned = candidate.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 20);
  const base = cleaned.length >= 3 ? cleaned : "gebeta_player";
  return `${base}_${userId.replace(/-/g, "").slice(0, 5)}`;
}

async function resolveUserContext(): Promise<{
  ctx: AuthContext | null;
  schemaMissing: boolean;
}> {
  if (isDemoModeEnabled()) {
    const cookieStore = await cookies();
    const demoUserId = cookieStore.get(DEMO_COOKIE_NAME)?.value;
    if (demoUserId) {
      const store = readDemoStore();
      const profile = store.profiles.find((p) => p.id === demoUserId);
      if (profile) {
        return {
          ctx: {
            userId: profile.id,
            email: `${profile.username}@demo.gebeta.local`,
            profile,
          },
          schemaMissing: false,
        };
      }
    }
    return { ctx: null, schemaMissing: false };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return { ctx: null, schemaMissing: false };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ctx: null, schemaMissing: false };

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (isMissingSchemaError(error)) {
    return { ctx: null, schemaMissing: true };
  }

  if (profile) {
    return {
      ctx: {
        userId: user.id,
        email: user.email ?? null,
        profile: profile as Profile,
      },
      schemaMissing: false,
    };
  }

  // User exists in Supabase Auth (e.g. created before migrations/trigger), auto-create profile safely
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const requestedRole = typeof meta.role === "string" ? meta.role : "gamer";
  const safeRole: UserRole = ["gamer", "zone_owner", "org_rep", "tournament_organizer"].includes(
    requestedRole
  )
    ? (requestedRole as UserRole)
    : "gamer";

  const username = buildFallbackUsername(user.email, user.id, meta);
  const displayName =
    typeof meta.display_name === "string" && meta.display_name.trim().length >= 2
      ? meta.display_name.trim()
      : username;

  const { data: inserted, error: insertError } = await supabase
    .from("profiles")
    .insert({
      id: user.id,
      username,
      display_name: displayName,
      role: safeRole,
      city: typeof meta.city === "string" ? meta.city : null,
      is_minor: Boolean(meta.is_minor),
    })
    .select("*")
    .single();

  if (isMissingSchemaError(insertError)) {
    return { ctx: null, schemaMissing: true };
  }

  if (!inserted) {
    return { ctx: null, schemaMissing: false };
  }

  return {
    ctx: {
      userId: user.id,
      email: user.email ?? null,
      profile: inserted as Profile,
    },
    schemaMissing: false,
  };
}

export async function getCurrentUserContext(): Promise<AuthContext | null> {
  const { ctx } = await resolveUserContext();
  return ctx;
}

export async function requireAuth(nextPath = "/dashboard"): Promise<AuthContext> {
  const { ctx, schemaMissing } = await resolveUserContext();
  if (schemaMissing) {
    redirect("/setup-database");
  }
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
