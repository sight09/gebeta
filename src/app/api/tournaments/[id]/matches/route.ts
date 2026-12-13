import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { tournamentMatchSchema } from "@/lib/validation/schemas";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { getDemoApiProfile } from "@/lib/demo/auth";
import { newDemoUuid, readDemoStore, writeDemoStore } from "@/lib/demo/store";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = tournamentMatchSchema.safeParse({ ...body, tournament_id: id });
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid match data" },
      { status: 400 }
    );
  }

  if (isDemoModeEnabled()) {
    const profile = await getDemoApiProfile();
    if (!profile) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const store = readDemoStore();
    const tournament = store.tournaments.find((t) => t.id === id);
    if (!tournament || (tournament.organizer_id !== profile.id && profile.role !== "admin")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const now = new Date().toISOString();
    const match = {
      id: newDemoUuid(),
      tournament_id: id,
      round_number: parsed.data.round_number,
      match_label: parsed.data.match_label,
      participant_a_name: parsed.data.participant_a_name,
      participant_b_name: parsed.data.participant_b_name,
      scheduled_at: parsed.data.scheduled_at || null,
      score_a: parsed.data.score_a ?? null,
      score_b: parsed.data.score_b ?? null,
      winner_name: parsed.data.winner_name || null,
      status: parsed.data.status,
      created_at: now,
      updated_at: now,
    };
    store.tournamentMatches.push(match);
    writeDemoStore(store);
    return NextResponse.json({ match }, { status: 201 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: tournament } = await supabase
    .from("tournaments")
    .select("organizer_id")
    .eq("id", id)
    .single();
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!tournament || (tournament.organizer_id !== user.id && profile?.role !== "admin")) {
    return NextResponse.json(
      { error: "Only the tournament organizer or an admin can manage matches and results." },
      { status: 403 }
    );
  }

  const { data, error } = await supabase
    .from("tournament_matches")
    .insert({
      tournament_id: id,
      round_number: parsed.data.round_number,
      match_label: parsed.data.match_label,
      participant_a_name: parsed.data.participant_a_name,
      participant_b_name: parsed.data.participant_b_name,
      scheduled_at: parsed.data.scheduled_at || null,
      score_a: parsed.data.score_a ?? null,
      score_b: parsed.data.score_b ?? null,
      winner_name: parsed.data.winner_name || null,
      status: parsed.data.status,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ match: data }, { status: 201 });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  if (!body?.match_id) {
    return NextResponse.json({ error: "match_id is required" }, { status: 400 });
  }

  if (isDemoModeEnabled()) {
    const profile = await getDemoApiProfile();
    if (!profile) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const store = readDemoStore();
    const tournament = store.tournaments.find((t) => t.id === id);
    if (!tournament || (tournament.organizer_id !== profile.id && profile.role !== "admin")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const idx = store.tournamentMatches.findIndex(
      (m) => m.id === body.match_id && m.tournament_id === id
    );
    if (idx === -1) return NextResponse.json({ error: "Match not found" }, { status: 404 });
    store.tournamentMatches[idx] = {
      ...store.tournamentMatches[idx],
      score_a: body.score_a ?? null,
      score_b: body.score_b ?? null,
      winner_name: body.winner_name ?? null,
      status: body.status ?? "completed",
      updated_at: new Date().toISOString(),
    };
    writeDemoStore(store);
    return NextResponse.json({ match: store.tournamentMatches[idx] });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: tournament } = await supabase
    .from("tournaments")
    .select("organizer_id")
    .eq("id", id)
    .single();
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!tournament || (tournament.organizer_id !== user.id && profile?.role !== "admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { data, error } = await supabase
    .from("tournament_matches")
    .update({
      score_a: body.score_a ?? null,
      score_b: body.score_b ?? null,
      winner_name: body.winner_name ?? null,
      status: body.status ?? "completed",
    })
    .eq("id", body.match_id)
    .eq("tournament_id", id)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ match: data });
}
