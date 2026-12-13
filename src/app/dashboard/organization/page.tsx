import { requireRole } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { readDemoStore } from "@/lib/demo/store";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { OrganizationDashboardClient } from "@/components/dashboard/OrganizationDashboardClient";
import type { Organization, Team } from "@/types/database";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Organization Dashboard",
};

export default async function OrganizationDashboardPage() {
  const ctx = await requireRole(["org_rep", "admin"], "/dashboard/organization");

  let organizations: Organization[] = [];
  let teams: Team[] = [];

  if (isDemoModeEnabled()) {
    const store = readDemoStore();
    organizations = store.organizations.filter((o) => o.owner_id === ctx.userId);
    teams = store.teams.filter((t) => t.captain_id === ctx.userId);
  } else {
    const supabase = await createServerSupabaseClient();
    const [orgsRes, teamsRes] = supabase
      ? await Promise.all([
          supabase
            .from("organizations")
            .select("*")
            .eq("owner_id", ctx.userId)
            .order("created_at", { ascending: false }),
          supabase
            .from("teams")
            .select("*")
            .eq("captain_id", ctx.userId)
            .order("created_at", { ascending: false }),
        ])
      : [{ data: [] }, { data: [] }];

    organizations = (orgsRes.data as Organization[]) ?? [];
    teams = (teamsRes.data as Team[]) ?? [];
  }

  return (
    <DashboardShell
      profile={ctx.profile}
      title="Organization Dashboard"
      subtitle="Manage your esports organization profile, verification status, and teams."
    >
      <OrganizationDashboardClient organizations={organizations} teams={teams} />
    </DashboardShell>
  );
}
