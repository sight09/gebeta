import { requireRole } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { readDemoStore } from "@/lib/demo/store";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { AdminDashboardClient } from "@/components/dashboard/AdminDashboardClient";
import type {
  Community,
  EthiopianGame,
  GamingZone,
  Organization,
  Profile,
  Report,
  Tournament,
} from "@/types/database";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Administrator Dashboard",
};

export default async function AdminDashboardPage() {
  const ctx = await requireRole(["admin"], "/dashboard/admin");

  if (isDemoModeEnabled()) {
    const store = readDemoStore();
    return (
      <DashboardShell
        profile={ctx.profile}
        title="Administrator Dashboard"
        subtitle="Verify gaming zones & organizations, review Ethiopian games, manage users, and resolve reports."
      >
        <AdminDashboardClient
          counts={{
            users: store.profiles.length,
            zones: store.zones.length,
            bookings: store.bookings.length,
            tournaments: store.tournaments.length,
          }}
          zones={store.zones}
          organizations={store.organizations}
          games={store.games}
          profiles={store.profiles}
          communities={store.communities}
          tournaments={store.tournaments}
          reports={store.reports}
        />
      </DashboardShell>
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return (
      <DashboardShell
        profile={ctx.profile}
        title="Administrator Dashboard"
        subtitle="Supabase connection required."
      >
        <p className="text-sm text-gebeta-muted">Database not connected.</p>
      </DashboardShell>
    );
  }

  const [
    usersCountRes,
    zonesCountRes,
    bookingsCountRes,
    tournamentsCountRes,
    zonesRes,
    orgsRes,
    gamesRes,
    profilesRes,
    commRes,
    tournRes,
    reportsRes,
  ] = await Promise.all([
    supabase.from("profiles").select("*", { count: "exact", head: true }),
    supabase.from("gaming_zones").select("*", { count: "exact", head: true }),
    supabase.from("bookings").select("*", { count: "exact", head: true }),
    supabase.from("tournaments").select("*", { count: "exact", head: true }),
    supabase.from("gaming_zones").select("*").order("created_at", { ascending: false }).limit(30),
    supabase.from("organizations").select("*").order("created_at", { ascending: false }).limit(30),
    supabase.from("games").select("*").order("created_at", { ascending: false }).limit(30),
    supabase.from("profiles").select("*").order("created_at", { ascending: false }).limit(50),
    supabase.from("communities").select("*").order("created_at", { ascending: false }).limit(20),
    supabase.from("tournaments").select("*").order("created_at", { ascending: false }).limit(20),
    supabase.from("reports").select("*").order("created_at", { ascending: false }).limit(30),
  ]);

  return (
    <DashboardShell
      profile={ctx.profile}
      title="Administrator Dashboard"
      subtitle="Verify gaming zones & organizations, review Ethiopian games, manage users, and resolve reports."
    >
      <AdminDashboardClient
        counts={{
          users: usersCountRes.count ?? 0,
          zones: zonesCountRes.count ?? 0,
          bookings: bookingsCountRes.count ?? 0,
          tournaments: tournamentsCountRes.count ?? 0,
        }}
        zones={(zonesRes.data as GamingZone[]) ?? []}
        organizations={(orgsRes.data as Organization[]) ?? []}
        games={(gamesRes.data as EthiopianGame[]) ?? []}
        profiles={(profilesRes.data as Profile[]) ?? []}
        communities={(commRes.data as Community[]) ?? []}
        tournaments={(tournRes.data as Tournament[]) ?? []}
        reports={(reportsRes.data as Report[]) ?? []}
      />
    </DashboardShell>
  );
}
