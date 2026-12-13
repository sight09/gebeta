import Link from "next/link";
import { Calendar, MapPin, Trophy } from "lucide-react";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getCurrentUserContext } from "@/lib/auth/rbac";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { readDemoStore } from "@/lib/demo/store";
import { formatDateTime } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SupabaseSetupNotice } from "@/components/ui/SupabaseSetupNotice";
import { EventRegisterButton } from "@/components/events/EventRegisterButton";
import type { GebetaEvent, Tournament } from "@/types/database";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Tournaments & Events",
};

export default async function TournamentsPage({
  searchParams,
}: {
  searchParams: Promise<{ format?: string; game?: string }>;
}) {
  const params = await searchParams;
  const formatFilter = params.format?.trim() ?? "";
  const gameFilter = params.game?.trim() ?? "";

  const demoMode = isDemoModeEnabled();
  const configured = isSupabaseConfigured();
  const authCtx = await getCurrentUserContext();
  let tournaments: Tournament[] = [];
  let events: GebetaEvent[] = [];
  let registeredEventIds = new Set<string>();

  if (demoMode) {
    const store = readDemoStore();
    tournaments = store.tournaments.filter((t) => t.status !== "draft");
    if (formatFilter) tournaments = tournaments.filter((t) => t.format === formatFilter);
    if (gameFilter) {
      const gf = gameFilter.toLowerCase();
      tournaments = tournaments.filter((t) => t.game_title.toLowerCase().includes(gf));
    }
    events = store.events.filter((e) => e.status !== "draft");
    if (authCtx) {
      registeredEventIds = new Set(
        store.eventRegistrations
          .filter((r) => r.profile_id === authCtx.userId && r.status !== "cancelled")
          .map((r) => r.event_id)
      );
    }
  } else if (configured) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      let tQuery = supabase
        .from("tournaments")
        .select("*")
        .neq("status", "draft")
        .order("start_date", { ascending: true });

      if (formatFilter) tQuery = tQuery.eq("format", formatFilter);
      if (gameFilter) tQuery = tQuery.ilike("game_title", `%${gameFilter}%`);

      const [tRes, eRes] = await Promise.all([
        tQuery,
        supabase
          .from("events")
          .select("*")
          .neq("status", "draft")
          .order("start_date", { ascending: true }),
      ]);

      tournaments = (tRes.data as Tournament[]) ?? [];
      events = (eRes.data as GebetaEvent[]) ?? [];

      if (authCtx) {
        const { data: myEventRegs } = await supabase
          .from("event_registrations")
          .select("event_id")
          .eq("profile_id", authCtx.userId)
          .neq("status", "cancelled");
        registeredEventIds = new Set((myEventRegs ?? []).map((r) => r.event_id));
      }
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">
            Esports Tournaments &amp; Events
          </h1>
          <p className="mt-1 text-sm text-gebeta-muted">
            Discover online and physical competitions across Ethiopia. Match results are
            published only by authorized organizers.
          </p>
        </div>
        <Link
          href="/dashboard/organizer"
          className="rounded-lg border border-gebeta-gold/50 px-4 py-2 text-xs font-semibold text-gebeta-gold-light hover:bg-gebeta-surface"
        >
          Organize a Tournament
        </Link>
      </div>

      {!configured && !demoMode && <SupabaseSetupNotice />}

      {/* Filters */}
      <form
        method="GET"
        action="/tournaments"
        className="flex flex-wrap gap-3 rounded-xl border border-gebeta-border bg-gebeta-charcoal p-4"
      >
        <input
          type="text"
          name="game"
          defaultValue={gameFilter}
          placeholder="Filter by game title..."
          className="flex-1 min-w-[200px] rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white focus:border-gebeta-gold focus:outline-none"
        />
        <select
          name="format"
          defaultValue={formatFilter}
          className="rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white focus:border-gebeta-gold focus:outline-none"
        >
          <option value="">All Formats</option>
          <option value="online">Online</option>
          <option value="physical">Physical</option>
          <option value="hybrid">Hybrid</option>
        </select>
        <button
          type="submit"
          className="rounded-lg bg-gebeta-gold px-4 py-2 text-sm font-semibold text-gebeta-black hover:bg-gebeta-gold-light"
        >
          Apply Filters
        </button>
      </form>

      {/* Tournaments */}
      <section className="space-y-4">
        <h2 className="flex items-center gap-2 font-display text-xl font-bold text-white">
          <Trophy className="h-5 w-5 text-gebeta-gold" />
          Tournaments
        </h2>

        {tournaments.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {tournaments.map((t) => (
              <Link
                key={t.id}
                href={`/tournaments/${t.slug}`}
                className="flex flex-col justify-between rounded-xl border border-gebeta-border bg-gebeta-charcoal p-5 hover:border-gebeta-gold/60 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-gebeta-gold">
                      {t.game_title}
                    </span>
                    <StatusBadge status={t.status} />
                  </div>
                  <h3 className="mt-3 font-display text-lg font-bold text-white">
                    {t.title}
                  </h3>
                  <p className="mt-2 line-clamp-2 text-xs text-gebeta-muted">
                    {t.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-gebeta-border space-y-1.5 text-xs text-gray-300">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-3.5 w-3.5 text-gebeta-gold" />
                    <span>{formatDateTime(t.start_date)}</span>
                  </div>
                  <div className="flex items-center justify-between text-gebeta-muted">
                    <span className="capitalize">
                      {t.format} • {t.competition_type}
                    </span>
                    <span className="text-gebeta-gold font-semibold">Details &rarr;</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-gebeta-border bg-gebeta-charcoal/50 p-8 text-center text-sm text-gebeta-muted">
            No published tournaments match your filters yet.
          </div>
        )}
      </section>

      {/* Community Events */}
      <section className="space-y-4 border-t border-gebeta-border pt-8">
        <h2 className="font-display text-xl font-bold text-white">
          Community Events &amp; Workshops
        </h2>

        {events.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2">
            {events.map((ev) => (
              <div
                key={ev.id}
                className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-gebeta-gold">
                      {ev.category.replace(/_/g, " ")}
                    </span>
                    <StatusBadge status={ev.status} />
                  </div>
                  <h3 className="mt-2 font-display text-lg font-bold text-white">
                    {ev.title}
                  </h3>
                  <p className="mt-2 text-xs text-gebeta-muted">{ev.description}</p>
                  <div className="mt-3 flex flex-wrap gap-4 text-xs text-gray-300">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-gebeta-gold" />
                      {formatDateTime(ev.start_date)}
                    </span>
                    {ev.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-gebeta-gold" />
                        {ev.location}
                        {ev.city ? `, ${ev.city}` : ""}
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <EventRegisterButton
                    eventId={ev.id}
                    isOpen={["published", "registration_open"].includes(ev.status)}
                    isLoggedIn={Boolean(authCtx)}
                    alreadyRegistered={registeredEventIds.has(ev.id)}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-gebeta-border bg-gebeta-charcoal/50 p-8 text-center text-sm text-gebeta-muted">
            No upcoming community events or workshops published yet.
          </div>
        )}
      </section>
    </div>
  );
}
