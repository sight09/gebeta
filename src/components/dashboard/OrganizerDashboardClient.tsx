"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Trophy } from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ETHIOPIAN_CITIES, formatDateTime } from "@/lib/utils";
import type { GebetaEvent, Tournament, TournamentMatch } from "@/types/database";

interface RegItem {
  id: string;
  tournament_id: string;
  status: string;
  profiles?: { display_name: string; username: string } | null;
}

export function OrganizerDashboardClient({
  tournaments,
  events,
  registrations,
  matches,
}: {
  tournaments: Tournament[];
  events: GebetaEvent[];
  registrations: RegItem[];
  matches: TournamentMatch[];
}) {
  const router = useRouter();

  // Tournament form
  const [title, setTitle] = useState("");
  const [gameTitle, setGameTitle] = useState("");
  const [format, setFormat] = useState("online");
  const [compType, setCompType] = useState("solo");
  const [bracketFormat, setBracketFormat] = useState("single_elimination");
  const [city, setCity] = useState("Addis Ababa");
  const [startDate, setStartDate] = useState("");
  const [limit, setLimit] = useState("32");
  const [prize, setPrize] = useState("");
  const [description, setDescription] = useState("");
  const [tMsg, setTMsg] = useState<string | null>(null);

  // Event form
  const [evTitle, setEvTitle] = useState("");
  const [evCategory, setEvCategory] = useState("meetup");
  const [evFormat, setEvFormat] = useState("physical");
  const [evLocation, setEvLocation] = useState("");
  const [evStart, setEvStart] = useState("");
  const [evDesc, setEvDesc] = useState("");
  const [evMsg, setEvMsg] = useState<string | null>(null);

  // Match scheduling form
  const [selectedTournamentId, setSelectedTournamentId] = useState(tournaments[0]?.id ?? "");
  const [roundNum, setRoundNum] = useState("1");
  const [matchLabel, setMatchLabel] = useState("Match 1");
  const [playerA, setPlayerA] = useState("");
  const [playerB, setPlayerB] = useState("");
  const [mMsg, setMMsg] = useState<string | null>(null);

  // Match result inputs
  const [scoreInputs, setScoreInputs] = useState<
    Record<string, { a: string; b: string; winner: string }>
  >({});

  async function createTournament(e: React.FormEvent) {
    e.preventDefault();
    setTMsg(null);
    const res = await fetch("/api/tournaments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        game_title: gameTitle,
        format,
        competition_type: compType,
        bracket_format: bracketFormat,
        city,
        start_date: startDate,
        participant_limit: limit ? Number(limit) : null,
        prize_info: prize,
        description,
        status: "registration_open",
      }),
    });
    const d = await res.json();
    if (res.ok) {
      setTitle("");
      setDescription("");
      setTMsg("Tournament published with Registration Open.");
      router.refresh();
    } else {
      setTMsg(d.error ?? "Unable to create tournament.");
    }
  }

  async function createEvent(e: React.FormEvent) {
    e.preventDefault();
    setEvMsg(null);
    const res = await fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: evTitle,
        category: evCategory,
        format: evFormat,
        location: evLocation,
        city,
        start_date: evStart,
        description: evDesc,
        status: "registration_open",
      }),
    });
    const d = await res.json();
    if (res.ok) {
      setEvTitle("");
      setEvDesc("");
      setEvMsg("Event published.");
      router.refresh();
    } else {
      setEvMsg(d.error ?? "Unable to create event.");
    }
  }

  async function addMatch(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedTournamentId) return;
    setMMsg(null);
    const res = await fetch(`/api/tournaments/${selectedTournamentId}/matches`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        round_number: Number(roundNum),
        match_label: matchLabel,
        participant_a_name: playerA,
        participant_b_name: playerB,
        status: "scheduled",
      }),
    });
    const d = await res.json();
    if (res.ok) {
      setPlayerA("");
      setPlayerB("");
      setMMsg("Match added to schedule.");
      router.refresh();
    } else {
      setMMsg(d.error ?? "Failed to schedule match.");
    }
  }

  async function saveMatchResult(m: TournamentMatch) {
    const val = scoreInputs[m.id] ?? { a: "0", b: "0", winner: "" };
    const res = await fetch(`/api/tournaments/${m.tournament_id}/matches`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        match_id: m.id,
        score_a: Number(val.a || 0),
        score_b: Number(val.b || 0),
        winner_name: val.winner || null,
        status: "completed",
      }),
    });
    if (res.ok) router.refresh();
  }

  async function updateRegStatus(
    tournamentId: string,
    registrationId: string,
    status: "approved" | "rejected"
  ) {
    const res = await fetch(`/api/tournaments/${tournamentId}/register`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ registration_id: registrationId, status }),
    });
    if (res.ok) router.refresh();
  }

  return (
    <div className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Create Tournament */}
        <form
          onSubmit={createTournament}
          className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-3 text-xs"
        >
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
            <Trophy className="h-5 w-5 text-gebeta-gold" /> Create Tournament
          </h2>
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Tournament title"
              className="rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white"
            />
            <input
              required
              value={gameTitle}
              onChange={(e) => setGameTitle(e.target.value)}
              placeholder="Game title (e.g. Tekken 8)"
              className="rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white"
            />
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              className="rounded-lg border border-gebeta-border bg-gebeta-black px-2.5 py-2 text-sm text-white"
            >
              <option value="online">Online</option>
              <option value="physical">Physical</option>
              <option value="hybrid">Hybrid</option>
            </select>
            <select
              value={compType}
              onChange={(e) => setCompType(e.target.value)}
              className="rounded-lg border border-gebeta-border bg-gebeta-black px-2.5 py-2 text-sm text-white"
            >
              <option value="solo">Solo (1v1)</option>
              <option value="team">Team</option>
            </select>
            <select
              value={bracketFormat}
              onChange={(e) => setBracketFormat(e.target.value)}
              className="rounded-lg border border-gebeta-border bg-gebeta-black px-2.5 py-2 text-sm text-white"
            >
              <option value="single_elimination">Single Elimination</option>
              <option value="double_elimination">Double Elimination</option>
              <option value="round_robin">Round Robin</option>
              <option value="swiss">Swiss</option>
            </select>
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="rounded-lg border border-gebeta-border bg-gebeta-black px-2.5 py-2 text-sm text-white"
            >
              {ETHIOPIAN_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              required
              type="datetime-local"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="rounded-lg border border-gebeta-border bg-gebeta-black px-2.5 py-2 text-sm text-white"
            />
            <input
              type="number"
              min={2}
              value={limit}
              onChange={(e) => setLimit(e.target.value)}
              placeholder="Max participants"
              className="rounded-lg border border-gebeta-border bg-gebeta-black px-2.5 py-2 text-sm text-white"
            />
          </div>
          <input
            value={prize}
            onChange={(e) => setPrize(e.target.value)}
            placeholder="Prize info (optional)"
            className="w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white"
          />
          <textarea
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Rules, check-in window, and tournament details..."
            className="w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white"
          />
          {tMsg && <p className="text-gebeta-gold-light">{tMsg}</p>}
          <button
            type="submit"
            className="w-full rounded-lg bg-gebeta-gold px-4 py-2 font-semibold text-gebeta-black"
          >
            Publish Tournament
          </button>
        </form>

        {/* Create Event */}
        <form
          onSubmit={createEvent}
          className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-3 text-xs"
        >
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
            <Plus className="h-5 w-5 text-gebeta-gold" /> Create Community Event / Workshop
          </h2>
          <input
            required
            value={evTitle}
            onChange={(e) => setEvTitle(e.target.value)}
            placeholder="Event title"
            className="w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white"
          />
          <div className="grid gap-2 sm:grid-cols-2">
            <select
              value={evCategory}
              onChange={(e) => setEvCategory(e.target.value)}
              className="rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white"
            >
              <option value="meetup">Meetup</option>
              <option value="workshop">Workshop</option>
              <option value="watch_party">Watch Party</option>
              <option value="community_night">Community Night</option>
              <option value="tournament">Tournament</option>
            </select>
            <select
              value={evFormat}
              onChange={(e) => setEvFormat(e.target.value)}
              className="rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white"
            >
              <option value="physical">Physical</option>
              <option value="online">Online</option>
            </select>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              value={evLocation}
              onChange={(e) => setEvLocation(e.target.value)}
              placeholder="Venue or stream link"
              className="rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white"
            />
            <input
              required
              type="datetime-local"
              value={evStart}
              onChange={(e) => setEvStart(e.target.value)}
              className="rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white"
            />
          </div>
          <textarea
            required
            rows={4}
            value={evDesc}
            onChange={(e) => setEvDesc(e.target.value)}
            placeholder="Describe the event agenda and who should attend..."
            className="w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white"
          />
          {evMsg && <p className="text-gebeta-gold-light">{evMsg}</p>}
          <button
            type="submit"
            className="w-full rounded-lg border border-gebeta-gold px-4 py-2 font-semibold text-gebeta-gold-light hover:bg-gebeta-black"
          >
            Publish Event
          </button>
        </form>
      </div>

      {/* Manage Tournaments, Registrations & Match Results */}
      <section className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-5">
        <h2 className="font-display text-lg font-bold text-white">
          My Tournaments ({tournaments.length}) &amp; Events ({events.length})
        </h2>

        {tournaments.length > 0 && (
          <div className="grid gap-4 md:grid-cols-2">
            {tournaments.map((t) => (
              <div
                key={t.id}
                className="rounded-lg border border-gebeta-border bg-gebeta-black p-4 text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <Link
                    href={`/tournaments/${t.slug}`}
                    className="text-sm font-semibold text-white hover:text-gebeta-gold"
                  >
                    {t.title}
                  </Link>
                  <StatusBadge status={t.status} />
                </div>
                <p className="text-gebeta-muted">
                  {t.game_title} • {formatDateTime(t.start_date)}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Registrations Review */}
        <div className="space-y-3 border-t border-gebeta-border pt-4">
          <h3 className="text-sm font-semibold text-white">
            Participant Registrations ({registrations.length})
          </h3>
          {registrations.length > 0 ? (
            <div className="space-y-2">
              {registrations.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gebeta-border bg-gebeta-black p-3 text-xs"
                >
                  <div>
                    <span className="font-semibold text-white">
                      {r.profiles?.display_name ?? "Participant"} (@{r.profiles?.username ?? "user"})
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={r.status} />
                    {r.status === "pending" && (
                      <>
                        <button
                          type="button"
                          onClick={() => updateRegStatus(r.tournament_id, r.id, "approved")}
                          className="rounded bg-ethiopia-green px-2.5 py-1 font-semibold text-white"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => updateRegStatus(r.tournament_id, r.id, "rejected")}
                          className="rounded bg-ethiopia-red px-2.5 py-1 font-semibold text-white"
                        >
                          Reject
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-gebeta-muted">No registrations yet.</p>
          )}
        </div>

        {/* Schedule Matches & Record Results */}
        {tournaments.length > 0 && (
          <div className="space-y-4 border-t border-gebeta-border pt-4">
            <h3 className="text-sm font-semibold text-white">
              Schedule Matches &amp; Record Results
            </h3>
            <form onSubmit={addMatch} className="grid gap-2 sm:grid-cols-6 text-xs">
              <select
                value={selectedTournamentId}
                onChange={(e) => setSelectedTournamentId(e.target.value)}
                className="sm:col-span-2 rounded border border-gebeta-border bg-gebeta-black px-2.5 py-2 text-white"
              >
                {tournaments.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                value={roundNum}
                onChange={(e) => setRoundNum(e.target.value)}
                placeholder="Round"
                className="rounded border border-gebeta-border bg-gebeta-black px-2.5 py-2 text-white"
              />
              <input
                required
                value={matchLabel}
                onChange={(e) => setMatchLabel(e.target.value)}
                placeholder="Match label"
                className="rounded border border-gebeta-border bg-gebeta-black px-2.5 py-2 text-white"
              />
              <input
                required
                value={playerA}
                onChange={(e) => setPlayerA(e.target.value)}
                placeholder="Participant A"
                className="rounded border border-gebeta-border bg-gebeta-black px-2.5 py-2 text-white"
              />
              <div className="flex gap-2">
                <input
                  required
                  value={playerB}
                  onChange={(e) => setPlayerB(e.target.value)}
                  placeholder="Participant B"
                  className="w-full rounded border border-gebeta-border bg-gebeta-black px-2.5 py-2 text-white"
                />
                <button
                  type="submit"
                  className="shrink-0 rounded bg-gebeta-gold px-3 py-2 font-semibold text-gebeta-black"
                >
                  Add
                </button>
              </div>
            </form>
            {mMsg && <p className="text-xs text-gebeta-gold-light">{mMsg}</p>}

            {matches.length > 0 && (
              <div className="space-y-2">
                {matches.map((m) => (
                  <div
                    key={m.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gebeta-border bg-gebeta-black p-3 text-xs"
                  >
                    <div>
                      <span className="text-gebeta-gold">R{m.round_number} {m.match_label}: </span>
                      <span className="text-white font-medium">
                        {m.participant_a_name} vs {m.participant_b_name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        placeholder="A"
                        defaultValue={m.score_a ?? ""}
                        onChange={(e) =>
                          setScoreInputs((prev) => ({
                            ...prev,
                            [m.id]: {
                              a: e.target.value,
                              b: prev[m.id]?.b ?? String(m.score_b ?? 0),
                              winner: prev[m.id]?.winner ?? m.winner_name ?? "",
                            },
                          }))
                        }
                        className="w-14 rounded border border-gebeta-border bg-gebeta-charcoal px-2 py-1 text-white"
                      />
                      <input
                        type="number"
                        min={0}
                        placeholder="B"
                        defaultValue={m.score_b ?? ""}
                        onChange={(e) =>
                          setScoreInputs((prev) => ({
                            ...prev,
                            [m.id]: {
                              a: prev[m.id]?.a ?? String(m.score_a ?? 0),
                              b: e.target.value,
                              winner: prev[m.id]?.winner ?? m.winner_name ?? "",
                            },
                          }))
                        }
                        className="w-14 rounded border border-gebeta-border bg-gebeta-charcoal px-2 py-1 text-white"
                      />
                      <input
                        placeholder="Winner name"
                        defaultValue={m.winner_name ?? ""}
                        onChange={(e) =>
                          setScoreInputs((prev) => ({
                            ...prev,
                            [m.id]: {
                              a: prev[m.id]?.a ?? String(m.score_a ?? 0),
                              b: prev[m.id]?.b ?? String(m.score_b ?? 0),
                              winner: e.target.value,
                            },
                          }))
                        }
                        className="w-28 rounded border border-gebeta-border bg-gebeta-charcoal px-2 py-1 text-white"
                      />
                      <button
                        type="button"
                        onClick={() => saveMatchResult(m)}
                        className="rounded bg-gebeta-gold px-2.5 py-1 font-semibold text-gebeta-black"
                      >
                        Save Result
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
