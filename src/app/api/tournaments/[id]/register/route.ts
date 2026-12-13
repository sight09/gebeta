import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { z } from "zod";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { getDemoApiProfile } from "@/lib/demo/auth";
import { newDemoUuid, readDemoStore, writeDemoStore } from "@/lib/demo/store";

const registerSchema = z.object({
  team_id: z.string().uuid().nullable().optional(),
  notes: z.string().trim().max(300).optional(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid registration payload" }, { status: 400 });
  }

  if (isDemoModeEnabled()) {
    const profile = await getDemoApiProfile();
    if (!profile) return NextResponse.json({ error: "Please log in to register." }, { status: 401 });
    const store = readDemoStore();
    const tournament = store.tournaments.find((t) => t.id === id);
    if (!tournament || tournament.status !== "registration_open") {
      return NextResponse.json({ error: "Registration is not open." }, { status: 400 });
    }
    const exists = store.tournamentRegistrations.find(
      (r) => r.tournament_id === id && r.participant_id === profile.id
    );
    if (exists) {
      return NextResponse.json({ error: "You are already registered." }, { status: 409 });
    }
    const now = new Date().toISOString();
    const reg = {
      id: newDemoUuid(),
      tournament_id: id,
      participant_id: profile.id,
      team_id: parsed.data.team_id ?? null,
      status: "pending" as const,
      seed: null,
      notes: parsed.data.notes ?? null,
      registered_at: now,
    };
    store.tournamentRegistrations.push(reg);
    store.notifications.unshift({
      id: newDemoUuid(),
      user_id: profile.id,
      type: "tournament_registration",
      title: "Tournament Registration Submitted",
      message: `Your registration for ${tournament.title} has been received.`,
      link_url: `/tournaments/${tournament.slug}`,
      is_read: false,
      metadata: {},
      created_at: now,
    });
    writeDemoStore(store);
    return NextResponse.json({ registration: reg }, { status: 201 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please log in to register." }, { status: 401 });

  const { data: tournament } = await supabase
    .from("tournaments")
    .select("id, title, status, participant_limit, registration_deadline")
    .eq("id", id)
    .single();

  if (!tournament || tournament.status !== "registration_open") {
    return NextResponse.json(
      { error: "Registration is not currently open for this tournament." },
      { status: 400 }
    );
  }

  if (
    tournament.registration_deadline &&
    new Date(tournament.registration_deadline) < new Date()
  ) {
    return NextResponse.json({ error: "Registration deadline has passed." }, { status: 400 });
  }

  if (tournament.participant_limit) {
    const { count } = await supabase
      .from("tournament_registrations")
      .select("*", { count: "exact", head: true })
      .eq("tournament_id", id)
      .in("status", ["pending", "approved"]);
    if ((count ?? 0) >= tournament.participant_limit) {
      return NextResponse.json({ error: "Tournament participant limit reached." }, { status: 409 });
    }
  }

  const { data, error } = await supabase
    .from("tournament_registrations")
    .insert({
      tournament_id: id,
      participant_id: user.id,
      team_id: parsed.data.team_id ?? null,
      notes: parsed.data.notes ?? null,
      status: "pending",
    })
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json(
        { error: "You are already registered for this tournament." },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await supabase.from("notifications").insert({
    user_id: user.id,
    type: "tournament_registration",
    title: "Tournament Registration Submitted",
    message: `Your registration for ${tournament.title} has been received.`,
    link_url: `/tournaments`,
  });

  return NextResponse.json({ registration: data }, { status: 201 });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const registrationId = body?.registration_id;
  const status = body?.status;
  if (!registrationId || !["approved", "rejected", "withdrawn"].includes(status)) {
    return NextResponse.json({ error: "Invalid status update" }, { status: 400 });
  }

  if (isDemoModeEnabled()) {
    const profile = await getDemoApiProfile();
    if (!profile) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const store = readDemoStore();
    const tournament = store.tournaments.find((t) => t.id === id);
    const isOrganizerOrAdmin =
      tournament?.organizer_id === profile.id || profile.role === "admin";
    if (status !== "withdrawn" && !isOrganizerOrAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const idx = store.tournamentRegistrations.findIndex(
      (r) => r.id === registrationId && r.tournament_id === id
    );
    if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });
    store.tournamentRegistrations[idx].status = status;
    writeDemoStore(store);
    return NextResponse.json({ registration: store.tournamentRegistrations[idx] });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: tournament } = await supabase
    .from("tournaments")
    .select("organizer_id, title")
    .eq("id", id)
    .single();
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const isOrganizerOrAdmin =
    tournament?.organizer_id === user.id || profile?.role === "admin";

  if (status !== "withdrawn" && !isOrganizerOrAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { data, error } = await supabase
    .from("tournament_registrations")
    .update({ status })
    .eq("id", registrationId)
    .eq("tournament_id", id)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ registration: data });
}
