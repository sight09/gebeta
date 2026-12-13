import Link from "next/link";
import { requireAuth } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { readDemoStore } from "@/lib/demo/store";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { GamerDashboardClient } from "@/components/dashboard/GamerDashboardClient";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { Booking } from "@/types/database";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Gamer Dashboard",
};

export default async function GamerDashboardPage() {
  const ctx = await requireAuth("/dashboard/gamer");

  let bookings: Array<
    Booking & { gaming_zones?: { name: string; slug: string; city: string; address: string } | null }
  > = [];
  let myTournaments: Array<{ id: string; status: string; title: string; slug: string }> = [];
  let myEvents: Array<{ id: string; status: string; title: string }> = [];
  let myCommunities: Array<{ id: string; name: string; slug: string }> = [];

  if (isDemoModeEnabled()) {
    const store = readDemoStore();
    bookings = store.bookings
      .filter((b) => b.gamer_id === ctx.userId)
      .map((b) => {
        const z = store.zones.find((zone) => zone.id === b.zone_id);
        return {
          ...b,
          gaming_zones: z
            ? { name: z.name, slug: z.slug, city: z.city, address: z.address }
            : null,
        };
      });
    myTournaments = store.tournamentRegistrations
      .filter((r) => r.participant_id === ctx.userId)
      .map((r) => {
        const t = store.tournaments.find((item) => item.id === r.tournament_id);
        return {
          id: r.id,
          status: r.status,
          title: t?.title ?? "Tournament",
          slug: t?.slug ?? "",
        };
      });
    myEvents = store.eventRegistrations
      .filter((r) => r.profile_id === ctx.userId)
      .map((r) => {
        const ev = store.events.find((item) => item.id === r.event_id);
        return { id: r.id, status: r.status, title: ev?.title ?? "Event" };
      });
    myCommunities = store.communityMembers
      .filter((m) => m.profile_id === ctx.userId)
      .map((m) => store.communities.find((c) => c.id === m.community_id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c))
      .map((c) => ({ id: c.id, name: c.name, slug: c.slug }));
  } else {
    const supabase = await createServerSupabaseClient();
    const [bookingsRes, tournRegRes, eventRegRes, commRes] = supabase
      ? await Promise.all([
          supabase
            .from("bookings")
            .select("*, gaming_zones(name, slug, city, address)")
            .eq("gamer_id", ctx.userId)
            .order("created_at", { ascending: false }),
          supabase
            .from("tournament_registrations")
            .select("id, status, tournaments(title, slug, game_title, start_date)")
            .eq("participant_id", ctx.userId),
          supabase
            .from("event_registrations")
            .select("id, status, events(title, start_date, category)")
            .eq("profile_id", ctx.userId),
          supabase
            .from("community_members")
            .select("communities(id, name, slug)")
            .eq("profile_id", ctx.userId),
        ])
      : [{ data: [] }, { data: [] }, { data: [] }, { data: [] }];

    bookings = (bookingsRes.data ?? []) as typeof bookings;
    myTournaments = (tournRegRes.data ?? []).map((r) => {
      const t = r.tournaments as unknown as { title: string; slug: string } | null;
      return {
        id: r.id,
        status: r.status,
        title: t?.title ?? "Tournament",
        slug: t?.slug ?? "",
      };
    });
    myEvents = (eventRegRes.data ?? []).map((r) => {
      const ev = r.events as unknown as { title: string } | null;
      return { id: r.id, status: r.status, title: ev?.title ?? "Event" };
    });
    myCommunities = (commRes.data ?? [])
      .map((m) => m.communities as unknown as { id: string; name: string; slug: string } | null)
      .filter((c): c is { id: string; name: string; slug: string } => Boolean(c));
  }

  return (
    <DashboardShell
      profile={ctx.profile}
      title="Gamer Dashboard"
      subtitle="Manage your bookings, tournament entries, favorite games, and communities."
    >
      <GamerDashboardClient profile={ctx.profile} bookings={bookings} />

      <div className="grid gap-6 md:grid-cols-3">
        <section className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-white">
            My Tournaments
          </h2>
          {myTournaments.length > 0 ? (
            <ul className="space-y-2 text-xs">
              {myTournaments.map((r) => (
                <li
                  key={r.id}
                  className="flex items-center justify-between rounded-lg border border-gebeta-border bg-gebeta-black p-2.5"
                >
                  <Link href={`/tournaments/${r.slug}`} className="text-white hover:text-gebeta-gold">
                    {r.title}
                  </Link>
                  <StatusBadge status={r.status} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-gebeta-muted">No tournament registrations yet.</p>
          )}
        </section>

        <section className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-white">
            My Event Registrations
          </h2>
          {myEvents.length > 0 ? (
            <ul className="space-y-2 text-xs">
              {myEvents.map((r) => (
                <li
                  key={r.id}
                  className="flex items-center justify-between rounded-lg border border-gebeta-border bg-gebeta-black p-2.5"
                >
                  <span className="text-white">{r.title}</span>
                  <StatusBadge status={r.status} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-gebeta-muted">No event registrations yet.</p>
          )}
        </section>

        <section className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-white">
            My Communities
          </h2>
          {myCommunities.length > 0 ? (
            <ul className="space-y-2 text-xs">
              {myCommunities.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/communities/${c.slug}`}
                    className="block rounded-lg border border-gebeta-border bg-gebeta-black p-2.5 text-gebeta-gold-light hover:border-gebeta-gold"
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-gebeta-muted">No communities joined yet.</p>
          )}
        </section>
      </div>
    </DashboardShell>
  );
}
