import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { eventCreateSchema } from "@/lib/validation/schemas";
import { uniqueSlug } from "@/lib/utils";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { getDemoApiProfile } from "@/lib/demo/auth";
import { newDemoUuid, readDemoStore, writeDemoStore } from "@/lib/demo/store";

export async function GET() {
  if (isDemoModeEnabled()) {
    const store = readDemoStore();
    return NextResponse.json({
      events: store.events.filter((e) => e.status !== "draft"),
    });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ events: [] });

  const { data, error } = await supabase
    .from("events")
    .select("*")
    .neq("status", "draft")
    .order("start_date", { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ events: data ?? [] });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = eventCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid event payload" },
      { status: 400 }
    );
  }

  if (isDemoModeEnabled()) {
    const profile = await getDemoApiProfile();
    if (!profile) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!["tournament_organizer", "org_rep", "zone_owner", "admin"].includes(profile.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const store = readDemoStore();
    const now = new Date().toISOString();
    const ev = {
      id: newDemoUuid(),
      organizer_id: profile.id,
      community_id: null,
      organization_id: null,
      zone_id: null,
      slug: uniqueSlug(parsed.data.title),
      title: parsed.data.title,
      description: parsed.data.description,
      image_url: null,
      game_title: parsed.data.game_title || null,
      category: parsed.data.category,
      format: parsed.data.format,
      location: parsed.data.location || null,
      city: parsed.data.city || null,
      start_date: parsed.data.start_date,
      end_date: parsed.data.end_date || null,
      registration_deadline: parsed.data.registration_deadline || null,
      participant_limit: parsed.data.participant_limit ?? null,
      status: parsed.data.status,
      created_at: now,
      updated_at: now,
    };
    store.events.unshift(ev);
    writeDemoStore(store);
    return NextResponse.json({ event: ev }, { status: 201 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, is_suspended")
    .eq("id", user.id)
    .single();

  if (
    !profile ||
    profile.is_suspended ||
    !["tournament_organizer", "org_rep", "zone_owner", "admin"].includes(profile.role)
  ) {
    return NextResponse.json(
      { error: "Insufficient permissions to create an event." },
      { status: 403 }
    );
  }

  const { data, error } = await supabase
    .from("events")
    .insert({
      organizer_id: user.id,
      slug: uniqueSlug(parsed.data.title),
      title: parsed.data.title,
      description: parsed.data.description,
      game_title: parsed.data.game_title || null,
      category: parsed.data.category,
      format: parsed.data.format,
      location: parsed.data.location || null,
      city: parsed.data.city || null,
      start_date: parsed.data.start_date,
      end_date: parsed.data.end_date || null,
      registration_deadline: parsed.data.registration_deadline || null,
      participant_limit: parsed.data.participant_limit ?? null,
      status: parsed.data.status,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ event: data }, { status: 201 });
}
