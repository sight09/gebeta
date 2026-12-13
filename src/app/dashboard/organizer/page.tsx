import { requireRole } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { readDemoStore } from "@/lib/demo/store";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { OrganizerDashboardClient } from "@/components/dashboard/OrganizerDashboardClient";
import type { GebetaEvent, Tournament, TournamentMatch } from "@/types/database";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Tournament Organizer Dashboard",
};

export default async function OrganizerDashboardPage() {
  const ctx = await requireRole(
    ["tournament_organizer", "org_rep", "admin"],
    "/dashboard/organizer"
  );

  let tournaments: Tournament[] = [];
  let events: GebetaEvent[] = [];
  let registrations: Array<{
    id: string;
    tournament_id: string;
    status: string;
    profiles?: { display_name: string; username: string } | null;
  }> = [];
  let matches: TournamentMatch[] = [];

  if (isDemoModeEnabled()) {
    const store = readDemoStore();
    tournaments = store.tournaments.filter((t) => t.organizer_id === ctx.userId);
    events = store.events.filter((e) => e.organizer_id === ctx.userId);
    const tIds = new Set(tournaments.map((t) => t.id));
    registrations = store.tournamentRegistrations
      .filter((r) => tIds.has(r.tournament_id))
      .map((r) => {
        const p = store.profiles.find((prof) => prof.id === r.participant_id);
        return {
          id: r.id,
          tournament_id: r.tournament_id,
          status: r.status,
          profiles: p ? { display_name: p.display_name, username: p.username } : null,
        };
      });
    matches = store.tournamentMatches.filter((m) => tIds.has(m.tournament_id));
  } else {
    const supabase = await createServerSupabaseClient();
    const [tRes, eRes] = supabase
      ? await Promise.all([
          supabase
            .from("tournaments")
            .select("*")
            .eq("organizer_id", ctx.userId)
            .order("created_at", { ascending: false }),
          supabase
            .from("events")
            .select("*")
            .eq("organizer_id", ctx.userId)
            .order("created_at", { ascending: false }),
        ])
      : [{ data: [] }, { data: [] }];

    tournaments = (tRes.data as Tournament[]) ?? [];
    events = (eRes.data as GebetaEvent[]) ?? [];
    const tournamentIds = tournaments.map((t) => t.id);

    const [regsRes, matchesRes] =
      supabase && tournamentIds.length > 0
        ? await Promise.all([
            supabase
              .from("tournament_registrations")
              .select("id, tournament_id, status, profiles!tournament_registrations_participant_id_fkey(display_name, username)")
              .in("tournament_id", tournamentIds)
              .order("registered_at", { ascending: false }),
            supabase
              .from("tournament_matches")
              .select("*")
              .in("tournament_id", tournamentIds)
              .order("round_number", { ascending: true }),
          ])
        : [{ data: [] }, { data: [] }];

    registrations = (regsRes.data ?? []) as unknown as typeof registrations;
    matches = (matchesRes.data as TournamentMatch[]) ?? [];
  }

  return (
    <DashboardShell
      profile={ctx.profile}
      title="Tournament Organizer Dashboard"
      subtitle="Create esports tournaments and community events, review registrations, and record match results."
    >
      <OrganizerDashboardClient
        tournaments={tournaments}
        events={events}
        registrations={registrations}
        matches={matches}
      />
    </DashboardShell>
  );
}
