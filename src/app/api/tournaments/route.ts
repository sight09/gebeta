import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { tournamentCreateSchema } from "@/lib/validation/schemas";
import { uniqueSlug } from "@/lib/utils";
import { checkRateLimit } from "@/lib/rate-limit";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { getDemoApiProfile } from "@/lib/demo/auth";
import { newDemoUuid, readDemoStore, writeDemoStore } from "@/lib/demo/store";

export async function GET() {
  if (isDemoModeEnabled()) {
    const store = readDemoStore();
    return NextResponse.json({
      tournaments: store.tournaments.filter((t) => t.status !== "draft"),
    });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ tournaments: [] });

  const { data, error } = await supabase
    .from("tournaments")
    .select("*")
    .neq("status", "draft")
    .order("start_date", { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ tournaments: data ?? [] });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = tournamentCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid tournament data" },
      { status: 400 }
    );
  }

  if (isDemoModeEnabled()) {
    const profile = await getDemoApiProfile();
    if (!profile) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!["tournament_organizer", "org_rep", "admin"].includes(profile.role)) {
      return NextResponse.json(
        { error: "Only Tournament Organizers, Organization Reps, or Admins can create tournaments." },
        { status: 403 }
      );
    }
    const store = readDemoStore();
    const now = new Date().toISOString();
    const tournament = {
      id: newDemoUuid(),
      organizer_id: profile.id,
      organization_id: null,
      zone_id: null,
      slug: uniqueSlug(parsed.data.title),
      title: parsed.data.title,
      description: parsed.data.description,
      banner_url: null,
      game_title: parsed.data.game_title,
      format: parsed.data.format,
      competition_type: parsed.data.competition_type,
      bracket_format: parsed.data.bracket_format,
      location: parsed.data.location || null,
      city: parsed.data.city || null,
      start_date: parsed.data.start_date,
      end_date: parsed.data.end_date || null,
      registration_deadline: parsed.data.registration_deadline || null,
      participant_limit: parsed.data.participant_limit ?? null,
      rules: parsed.data.rules || null,
      prize_info: parsed.data.prize_info || null,
      status: parsed.data.status,
      created_at: now,
      updated_at: now,
    };
    store.tournaments.unshift(tournament);
    writeDemoStore(store);
    return NextResponse.json({ tournament }, { status: 201 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rl = checkRateLimit(`tournament-create:${user.id}`, 10, 60_000);
  if (!rl.allowed) return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, is_suspended")
    .eq("id", user.id)
    .single();

  if (
    !profile ||
    profile.is_suspended ||
    !["tournament_organizer", "org_rep", "admin"].includes(profile.role)
  ) {
    return NextResponse.json(
      { error: "Only Tournament Organizers, Organization Reps, or Admins can create tournaments." },
      { status: 403 }
    );
  }

  const { data, error } = await supabase
    .from("tournaments")
    .insert({
      organizer_id: user.id,
      slug: uniqueSlug(parsed.data.title),
      title: parsed.data.title,
      description: parsed.data.description,
      game_title: parsed.data.game_title,
      format: parsed.data.format,
      competition_type: parsed.data.competition_type,
      bracket_format: parsed.data.bracket_format,
      location: parsed.data.location || null,
      city: parsed.data.city || null,
      start_date: parsed.data.start_date,
      end_date: parsed.data.end_date || null,
      registration_deadline: parsed.data.registration_deadline || null,
      participant_limit: parsed.data.participant_limit ?? null,
      rules: parsed.data.rules || null,
      prize_info: parsed.data.prize_info || null,
      status: parsed.data.status,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ tournament: data }, { status: 201 });
}
