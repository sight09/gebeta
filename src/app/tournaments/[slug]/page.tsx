import Link from "next/link";
import { notFound } from "next/navigation";
import { Calendar, MapPin, ShieldCheck, Trophy, Users } from "lucide-react";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getCurrentUserContext } from "@/lib/auth/rbac";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { readDemoStore } from "@/lib/demo/store";
import { formatDateTime } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ReportButton } from "@/components/ui/ReportModal";
import { TournamentRegisterButton } from "@/components/tournaments/TournamentRegisterButton";
import type { Tournament, TournamentMatch } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function TournamentDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const authCtx = await getCurrentUserContext();

  let typed: Tournament & {
    profiles?: { username: string; display_name: string } | null;
  };
  let matchList: TournamentMatch[] = [];
  let alreadyRegistered = false;
  let regCount = 0;

  if (isDemoModeEnabled()) {
    const store = readDemoStore();
    const found = store.tournaments.find((t) => t.slug === slug);
    if (!found) notFound();
    const org = store.profiles.find((p) => p.id === found.organizer_id);
    typed = {
      ...found,
      profiles: org ? { username: org.username, display_name: org.display_name } : null,
    };
    matchList = store.tournamentMatches
      .filter((m) => m.tournament_id === found.id)
      .sort((a, b) => a.round_number - b.round_number);
    alreadyRegistered = Boolean(
      authCtx &&
        store.tournamentRegistrations.some(
          (r) =>
            r.tournament_id === found.id &&
            r.participant_id === authCtx.userId &&
            r.status !== "withdrawn"
        )
    );
    regCount = store.tournamentRegistrations.filter(
      (r) => r.tournament_id === found.id && (r.status === "pending" || r.status === "approved")
    ).length;
  } else {
    const supabase = await createServerSupabaseClient();
    if (!supabase) notFound();

    const { data: tournament } = await supabase
      .from("tournaments")
      .select("*, profiles!tournaments_organizer_id_fkey(username, display_name)")
      .eq("slug", slug)
      .single();

    if (!tournament) notFound();
    typed = tournament as Tournament & {
      profiles?: { username: string; display_name: string } | null;
    };

    const [{ data: matches }, myRegRes, regCountRes] = await Promise.all([
      supabase
        .from("tournament_matches")
        .select("*")
        .eq("tournament_id", typed.id)
        .order("round_number", { ascending: true }),
      authCtx
        ? supabase
            .from("tournament_registrations")
            .select("id, status")
            .eq("tournament_id", typed.id)
            .eq("participant_id", authCtx.userId)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      supabase
        .from("tournament_registrations")
        .select("*", { count: "exact", head: true })
        .eq("tournament_id", typed.id)
        .in("status", ["pending", "approved"]),
    ]);

    matchList = (matches as TournamentMatch[]) ?? [];
    alreadyRegistered = Boolean(myRegRes.data && myRegRes.data.status !== "withdrawn");
    regCount = regCountRes.count ?? 0;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex items-center justify-between">
        <Link href="/tournaments" className="text-xs text-gebeta-gold hover:underline">
          &larr; Back to Tournaments
        </Link>
        <ReportButton
          targetType="tournament"
          targetId={typed.id}
          targetName={typed.title}
        />
      </div>

      <div className="rounded-2xl border border-gebeta-border bg-gebeta-charcoal p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded bg-gebeta-black px-2.5 py-1 text-xs font-semibold text-gebeta-gold">
                {typed.game_title}
              </span>
              <StatusBadge status={typed.status} />
            </div>
            <h1 className="font-display text-3xl font-extrabold text-white">
              {typed.title}
            </h1>
            {typed.profiles && (
              <p className="text-xs text-gebeta-muted">
                Organized by{" "}
                <Link
                  href={`/gamers/${typed.profiles.username}`}
                  className="text-gebeta-gold-light hover:underline"
                >
                  {typed.profiles.display_name}
                </Link>
              </p>
            )}
          </div>

          <TournamentRegisterButton
            tournamentId={typed.id}
            isOpen={typed.status === "registration_open"}
            isLoggedIn={Boolean(authCtx)}
            alreadyRegistered={alreadyRegistered}
          />
        </div>

        <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-line">
          {typed.description}
        </p>

        <div className="grid gap-4 border-t border-gebeta-border pt-4 sm:grid-cols-4 text-xs">
          <div className="space-y-1">
            <span className="text-gebeta-muted flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-gebeta-gold" /> Start Date
            </span>
            <p className="font-medium text-white">{formatDateTime(typed.start_date)}</p>
          </div>
          <div className="space-y-1">
            <span className="text-gebeta-muted flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-gebeta-gold" /> Format &amp; Location
            </span>
            <p className="font-medium text-white capitalize">
              {typed.format} {typed.city ? `• ${typed.city}` : ""}
            </p>
          </div>
          <div className="space-y-1">
            <span className="text-gebeta-muted flex items-center gap-1">
              <Trophy className="h-3.5 w-3.5 text-gebeta-gold" /> Bracket
            </span>
            <p className="font-medium text-white capitalize">
              {typed.bracket_format.replace(/_/g, " ")} ({typed.competition_type})
            </p>
          </div>
          <div className="space-y-1">
            <span className="text-gebeta-muted flex items-center gap-1">
              <Users className="h-3.5 w-3.5 text-gebeta-gold" /> Registrations
            </span>
            <p className="font-medium text-white">
              {regCount}
              {typed.participant_limit ? ` / ${typed.participant_limit}` : ""}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="lg:col-span-7 rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-white">
            Match Schedule &amp; Results
          </h2>
          {matchList.length > 0 ? (
            <div className="space-y-3">
              {matchList.map((m) => (
                <div
                  key={m.id}
                  className="rounded-lg border border-gebeta-border bg-gebeta-black p-4 text-xs space-y-2"
                >
                  <div className="flex items-center justify-between text-gebeta-muted">
                    <span>
                      Round {m.round_number} • {m.match_label}
                    </span>
                    <StatusBadge status={m.status} />
                  </div>
                  <div className="flex items-center justify-between text-sm font-semibold text-white">
                    <span>{m.participant_a_name}</span>
                    <span className="text-gebeta-gold">
                      {m.score_a !== null && m.score_b !== null
                        ? `${m.score_a} - ${m.score_b}`
                        : "vs"}
                    </span>
                    <span>{m.participant_b_name}</span>
                  </div>
                  {m.winner_name && (
                    <div className="text-[11px] text-emerald-300">
                      Winner: {m.winner_name}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-gebeta-muted">
              No matches scheduled yet. Official schedules and results will be posted by
              the tournament organizer.
            </p>
          )}
        </section>

        <section className="lg:col-span-5 space-y-6">
          {typed.prize_info && (
            <div className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-2">
              <h3 className="font-display text-base font-bold text-white">
                Prize &amp; Recognition
              </h3>
              <p className="text-xs text-gray-300 whitespace-pre-line">
                {typed.prize_info}
              </p>
            </div>
          )}

          <div className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-2">
            <h3 className="flex items-center gap-1.5 font-display text-base font-bold text-white">
              <ShieldCheck className="h-4 w-4 text-gebeta-gold" />
              Rules &amp; Eligibility
            </h3>
            <p className="text-xs text-gebeta-muted whitespace-pre-line">
              {typed.rules || "Standard fair-play and organizer guidelines apply."}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
